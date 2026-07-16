# Programming test for a series E company

This test was done at the request of a company that reached out to me about a Staff level role focused on Angular development. The test asked for the ability to upload a csv via a file picker and then validate the data provided by the CSV using a checksum. I passed this test.

I had to both write the code and implement a UI design/styleguide of my choosing, a screenshot of what I designed can be seen below:

<img src="src/assets/project-screenshot.png" width="480">

## Project Structure

For an application this small that has a specific internal-only use, you can streamline some logic into fewer components and no services, but given that this is a test, I attempted to build out a structure that more aligned with how I would begin to work on a larger scale project.

- All components and services live in the `src/libs` directory
  - **csv-management**: Holds the upload/file picker component and does some basic extraction validation. In a larger project this could be expanded on to support various other non-csv file types
  - **policy-validation**: Holds the wrapper component, the table specific to this data type, and a service that longer term could be used to validate policy number data in other contexts/applications from a centralized place
  - **ui**: Wrapper UI components that do not contain any meaningful logic, components in this lib should be "dumb" and used to help standardize parts of the user experience across applications

Global styles have been broken out into individual stylesheets that live in the `src/stylesheets` directory that then gets imported into the root `styles.scss` file.

## Assumptions

Per the test doc, I am assuming this is an internal application being used by internal staff who understand its purpose and will use it in good-faith and not attempt to break it.

There are csv file and data validation elements in the project within the [csv-uploader.component](src/libs/csv-management/csv-uploader/csv-uploader.component.ts) and the [policy-validation.service](src/libs/policy-validation/policy-validation.service.ts) that should validate the core use cases around data structure/file type, but this validation could be further expanded upon in the future. Again the asumption was this would be used by trained staff.

## AI Disclosures

**TLDR: I used AI for writing the unit tests**

I wrote all the components and services by hand (there were actually some overlap items like the filepicker that I had built in [personal projects before](https://github.com/patrickstracey/NestAng-Starter/blob/main/frontend/src/app/modules/uploads/uploader/uploader.component.ts) and used as a baseline for this project).

However, I did use Claude to write unit tests for the core components and services:

- [csv-uploader.component.spec](src/libs/csv-management/csv-uploader/csv-uploader.component.spec.ts)
- [policy-ocr-reader.component.spec](src/libs/policy-validation/policy-ocr-reader/policy-ocr-reader.component.spec.ts)
- [policy-validation.service.spec](src/libs/policy-validation/policy-validation.service.spec.ts)

I find tasks like this are a good use of cheaper models that scaffold out a good suite of tests quite quickly. Typically in projects I lead we focus on unit tests for services and logic heavy components, while leaning on e2e tests like playwright or Cypress for the actual user experience. I find Cypress/Playwright testing to be great tools for also introducing dev-curious teammates into the world of programming.

## Potential Future Improvements

- Sort policy numbers by status to better help users more easily digest where the errors may lie
- Expand upon the `isValid` field to denote why a policy number was rejected for being invalid within the table
- When sending the API request, only send valid policy numbers (unless a reason for processing invalid numbers exists)
- Denote on the table which policy numbers were successfully submitted to the API

## Running this project

The app will default to running on localhost:4200.

### Install
Before running, please install dependencies with `npm install`.

_**Note:** As a lightweight package safety measure, a `.npmrc` file has been added to ensure installed packages are at least seven days old._

### Run
To run the app, enter the command `npm start` in the terminal.

### Test
To run tests, enter the command `npm test`.
