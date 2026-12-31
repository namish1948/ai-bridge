from pathlib import Path
from playwright.sync_api import sync_playwright
import io
import json
import zipfile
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
    # A multi-part archive can contain malformed or empty conversation files.
    payload=io.BytesIO()
    with zipfile.ZipFile(payload,"w",compression=zipfile.ZIP_DEFLATED) as archive:
        for index,title in ((1,"First shard"),(4,"Last shard")):
            archive.writestr(f"conversations-{index}.json",json.dumps([
                {"title":title,"messages":[{"role":"user","text":"Fictional text"}]}
            ]))
        archive.writestr("conversations-2.json","[]")
        archive.writestr("conversations-3.json","{broken JSON")
    page.set_input_files("#file",{"name":"split.zip","mimeType":"application/zip","buffer":payload.getvalue()})
    page.wait_for_function("document.querySelector('#status').textContent.includes('2 conversations imported')")
    status=page.inner_text("#status")
    assert "conversations-2.json" in status and "No supported readable conversations" in status
    assert "conversations-3.json" in status and "Invalid JSON" in status
    assert page.inner_text("#count")=="4"
    page.get_by_role("button",name="First shard",exact=False).click()
    assert "Fictional text" in page.inner_text("#preview")
    browser.close()
