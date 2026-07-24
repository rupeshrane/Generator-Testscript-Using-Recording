# Privacy Safe Business Test Recorder V5

## Purpose

V5 is a generic robust foundation for recording business-level UI actions and converting them into section-aware test scripts.

It intentionally does not use AI, LLMs, external APIs, or remote processing.

## Business action model

Instead of keeping raw browser events as the final test case, V5 tries to normalize them into actions such as:

- Enter information in the First Name field.
- Select an option in the Gender field.
- Select the Business Unit checkbox.
- Click the Save button.
- Select the Personal Information tab.

## Privacy

The recorder never intentionally reads or stores:

- input.value
- textarea.value
- password contents
- selected option text
- typed characters

Only semantic information is retained, such as the field label and action type.

## Sections

The section resolver checks:

- headings
- legends
- ARIA headings
- common section/panel/card title patterns
- DOM hierarchy

## Deduplication

The recorder attempts to merge or suppress:

- repeated input events
- click + text-entry sequences
- dropdown open + option selection sequences

The goal is one business action per logical test step.

## Excel

The extension expects a local SheetJS browser build:

`xlsx.full.min.js`

Place it beside `manifest.json`:

privacy_safe_business_recorder_v5/
├── manifest.json
├── xlsx.full.min.js
├── background/
├── content/
├── core/
├── generator/
├── export/
└── popup/

No CDN is used.

## Install

1. Extract the ZIP.
2. Add `xlsx.full.min.js` beside `manifest.json`.
3. Open `chrome://extensions`.
4. Enable Developer mode.
5. Select Load unpacked.
6. Select the folder containing `manifest.json`.
7. Refresh the application page.
8. Open the extension.
9. Enter a Test Case Title.
10. Start Recording.
11. Perform the application workflow.
12. Stop Recording.
13. Generate Test Case.
14. Review the output.
15. Export Excel.

## Important limitation

This is a generic browser extension foundation. No Chrome extension can guarantee universal support for every application. Browser security can restrict cross-origin iframe content. Closed Shadow DOM and canvas-rendered controls may require application-specific adapters.

For a particular enterprise application, the next step should be to add an application adapter based on the application's actual DOM patterns.