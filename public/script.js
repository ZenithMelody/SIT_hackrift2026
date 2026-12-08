
/* =================================
   1. LANGUAGE SELECTION
================================= */

const languageOptions = document.querySelectorAll(".language-option");
const startButton = document.getElementById("startButton");

const heroSection = document.querySelector(".hero");
const uploadSection = document.getElementById("upload-section");

let selectedLanguage = "";


languageOptions.forEach(option => {

    option.addEventListener("click", function () {

        // Remove selection from all language cards
        languageOptions.forEach(card => {
            card.classList.remove("selected");
        });

        // Highlight the selected card
        this.classList.add("selected");

        // Store selected language
        selectedLanguage = this.dataset.language;

        console.log("Selected language:", selectedLanguage);

    });

});


startButton.addEventListener("click", function () {

    if (!selectedLanguage) {
        alert("Please select your preferred language first!");
        return;
    }

    // Hide the welcome section
    heroSection.hidden = true;

    // Show the upload section
    uploadSection.hidden = false;

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

});


/* =================================
   2. FILE UPLOAD
================================= */

const formFile = document.getElementById("formFile");
const uploadBox = document.getElementById("uploadBox");

const fileInfo = document.getElementById("fileInfo");
const fileName = document.getElementById("fileName");
const fileSize = document.getElementById("fileSize");

const removeFile = document.getElementById("removeFile");
const demoButton = document.getElementById("demoButton");

let selectedFile = null;


function clearSelectedFile() {
    selectedFile = null;
    formFile.value = "";
    fileInfo.hidden = true;
    fileName.textContent = "";
    fileSize.textContent = "";
}


// Check and display the selected file
function handleFile(file) {

    if (!file) {
        return;
    }

    const allowedTypes = [
        "application/pdf",
        "image/jpeg",
        "image/png"
    ];
    const allowedExtensions = [".pdf", ".jpg", ".jpeg", ".png"];
    const lowerName = (file.name || "").toLowerCase();
    const hasValidExtension = allowedExtensions.some(ext => lowerName.endsWith(ext));

    const maxSize = 10 * 1024 * 1024; // 10 MB

    // Check file format
    if (!allowedTypes.includes(file.type) && !hasValidExtension) {

        alert("Please upload a PDF, JPG or PNG file.");

        clearSelectedFile();
        return;
    }

    // Check file size
    if (file.size > maxSize) {

        alert("File is too large. Maximum size is 10 MB.");

        clearSelectedFile();
        return;
    }

    // Store selected file
    selectedFile = file;

    // Display file information
    fileName.textContent = file.name;

    fileSize.textContent =
        (file.size / (1024 * 1024)).toFixed(2) + " MB";

    fileInfo.hidden = false;

    console.log("File selected:", file.name);

}


// Handle normal file selection
formFile.addEventListener("change", function () {

    handleFile(this.files[0]);

});


// Handle dragging a file over the upload area
uploadBox.addEventListener("dragover", function (event) {

    event.preventDefault();

    uploadBox.classList.add("drag-over");

});


// Handle leaving the upload area
uploadBox.addEventListener("dragleave", function () {

    uploadBox.classList.remove("drag-over");

});


// Handle dropping a file
uploadBox.addEventListener("drop", function (event) {

    event.preventDefault();

    uploadBox.classList.remove("drag-over");

    handleFile(event.dataTransfer.files[0]);

});


// Remove selected file
removeFile.addEventListener("click", function () {

    clearSelectedFile();

    console.log("File removed");

});


/* =================================
   3. DEMO FORM BUTTON
================================= */

demoButton.addEventListener("click", function () {

    alert(
        "Welcome to the Bondhu Demo Form!\n\n" +
        "Selected language: " + selectedLanguage +
        "\n\nNext, Bondhu will guide you through a sample medical registration form."
    );

});


const translateButton = document.getElementById("translateButton");
const translationStatus = document.getElementById("translationStatus");
const translationResults = document.getElementById("translationResults");

const languageCodes = {
    English: "English",
    Bengali: "Bengali",
    Tamil: "Tamil",
    Burmese: "Burmese",
    Mandarin: "Mandarin",
    Hindi: "Hindi"
};

translateButton.addEventListener("click", async () => {
    const file = selectedFile || formFile.files[0];

    if (!file) {
        translationStatus.textContent = "Please upload a PDF, JPG, or PNG file first.";
        return;
    }

    if (!selectedLanguage) {
        translationStatus.textContent = "Please select a language first.";
        return;
    }

    const formData = new FormData();

    formData.append("file", file);
    formData.append("language", languageCodes[selectedLanguage]);

    translateButton.disabled = true;
    translationStatus.textContent = "Translating your form...";
    translationResults.replaceChildren();

    const apiUrl = window.location.port === "8000"
        ? "/api/translate"
        : "http://127.0.0.1:8000/api/translate";

    try {
        const response = await fetch(
            apiUrl,
            {
                method: "POST",
                body: formData
            }
        );

        const contentType = response.headers.get("content-type") || "";
        const result = contentType.includes("application/json")
            ? await response.json()
            : { detail: await response.text() };

        if (!response.ok) {
            throw new Error(result.detail || "Translation failed.");
        }

        translationStatus.textContent =
            "Translation completed successfully!";

        result.pages.forEach((page) => {
            const pageSection = document.createElement("section");
            const heading = document.createElement("h3");
            const content = document.createElement("p");

            heading.textContent = `Page ${page.page} (${page.source_type})`;
            content.textContent = page.text;

            content.style.whiteSpace = "pre-wrap";

            pageSection.appendChild(heading);
            pageSection.appendChild(content);

            translationResults.appendChild(pageSection);
        });

    } catch (error) {
        translationStatus.textContent = error.message;
    } finally {
        translateButton.disabled = false;
    }
});
