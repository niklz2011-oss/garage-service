"""Test the public Garage UI with throwaway browser contexts and synthetic data."""
import functools
import http.server
import json
import os
import re
import shutil
import tempfile
import threading
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ("index.html", "sw.js", "app.webmanifest", "icon-192.png",
          "icon-512.png", "photos", "themes", "ocr")
NOTE_VW = "Учебное ТО: Туарег"
NOTE_SU = "Учебное ТО: Subaru"


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


def smoke(url, temporary):
    with sync_playwright() as pw:
        executable = os.getenv("GARAGE_CHROMIUM_EXECUTABLE")
        browser = pw.chromium.launch(**({"executable_path": executable} if executable else {}))
        errors = []

        def open_app(context):
            page = context.new_page()
            page.on("pageerror", lambda error: errors.append(str(error)))
            assert page.goto(url).ok
            expect(page.locator("#car")).to_contain_text("Touareg")
            expect(page.locator('[data-car="su"]')).to_have_text("Subaru Outback")
            return page

        def enter_service(page, car, mileage, note):
            page.locator(f'[data-car="{car}"]').click()
            form = page.locator("#done")
            form.locator('[name="id"]').select_option("oil")
            form.locator('[name="date"]').fill("2020-02-03")
            form.locator('[name="km"]').fill(str(mileage))
            form.locator('[name="note"]').fill(note)
            form.get_by_role("button", name="Записать выполненную работу").click()
            expect(page.locator("#hist")).to_contain_text(note)

        def import_file(page, file, message, accept):
            prompts = []

            def handle_dialog(dialog):
                prompts.append((dialog.type, dialog.message))
                (dialog.accept if accept else dialog.dismiss)()

            page.once("dialog", handle_dialog)
            control = page.locator("#import")
            control.set_input_files(file)
            expect(control).to_have_value("")
            assert len(prompts) == 1 and message in prompts[0][1], prompts
            return prompts[0][0]

        # A desktop and a mobile viewport exercise the same GitHub Pages subpath.
        with browser.new_context(accept_downloads=True) as source:
            page = open_app(source)
            enter_service(page, "vw", 12000, NOTE_VW)
            enter_service(page, "su", 13000, NOTE_SU)
            with page.expect_download() as event:
                page.locator("#export").click()
            download = event.value
            assert re.fullmatch(r"Гараж-ТО-\d{4}-\d{2}-\d{2}\.json", download.suggested_filename)
            backup = temporary / "synthetic-backup.json"
            download.save_as(backup)
            data = json.loads(backup.read_text())
            assert data["v"] == 2 and set(data["cars"]) == {"vw", "su"}
            for key, note in (("vw", NOTE_VW), ("su", NOTE_SU)):
                assert [row["note"] for row in data["cars"][key]["hist"]] == [note]

        with browser.new_context(viewport={"width": 393, "height": 852}, is_mobile=True,
                                 has_touch=True) as target:
            page = open_app(target)
            expect(page.locator("#hist")).not_to_contain_text(NOTE_VW)
            message = "Заменить текущие записи всех машин"
            assert import_file(page, backup, message, accept=False) == "confirm"
            expect(page.locator("#hist")).not_to_contain_text(NOTE_VW)
            assert import_file(page, backup, message, accept=True) == "confirm"
            expect(page.locator("#msg")).to_contain_text("Копия восстановлена")
            expect(page.locator("#hist")).to_contain_text(NOTE_VW)
            page.reload()
            expect(page.locator("#hist")).to_contain_text(NOTE_VW)
            page.locator('[data-car="su"]').click()
            expect(page.locator("#hist")).to_contain_text(NOTE_SU)
            invalid = temporary / "invalid-backup.json"
            invalid.write_text('{"v": 2, "cars": {}}')
            assert import_file(page, invalid, "Записи не изменены", accept=True) == "alert"
            expect(page.locator("#hist")).to_contain_text(NOTE_SU)

        assert not errors, errors
        browser.close()


if __name__ == "__main__":
    with tempfile.TemporaryDirectory(prefix="garage-smoke-") as tmp:
        temporary = Path(tmp)
        www = temporary / "www"
        app = www / "garage-service"
        app.mkdir(parents=True)
        for entry in PUBLIC:
            src, dst = ROOT / entry, app / entry
            shutil.copytree(src, dst) if src.is_dir() else shutil.copy2(src, dst)
        handler = functools.partial(QuietHandler, directory=www)
        with http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
            worker = threading.Thread(target=server.serve_forever, daemon=True)
            worker.start()
            try:
                smoke(f"http://127.0.0.1:{server.server_port}/garage-service/", temporary)
            finally:
                server.shutdown()
                worker.join()
    print("PASS: Garage starts; two-car export, cancelled restore, confirmed restore, reload and invalid file.")
