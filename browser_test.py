from pathlib import Path
from playwright.sync_api import sync_playwright
import json
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    page=browser.new_page(viewport={"width":390,"height":840})
    page.goto(Path("index.html").resolve().as_uri())
    assert "hidden" in page.inner_text("#preview")
    page.click("#paste")
    page.fill("#raw","User: Hello\nAssistant: Taylor at demo@example.com")
    page.click("#accept")
    page.fill("#terms","Taylor")
    page.fill("#query","Hello")
    with page.expect_download() as event:
        page.click("#json")
    record=json.loads(event.value.path().read_text())
    assert record["messages"][1]["text"]=="[hidden] at [hidden]"
    page.set_input_files("#file",{"name":"test.json","mimeType":"application/json","buffer":json.dumps(record).encode()})
    page.wait_for_function("document.querySelector('#status').textContent.includes('imported')")
    assert page.inner_text("#count")=="2"
    browser.close()
