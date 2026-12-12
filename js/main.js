document.addEventListener("DOMContentLoaded", () => {

    // Automatically update footer year
    const yearElement = document.getElementById("current-year");

    if (yearElement) {
        yearElement.textContent = new Date().getFullYear();
    }

    console.log("MyTurn! Homepage loaded successfully.");

});
