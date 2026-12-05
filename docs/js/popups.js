/* Constants */
const TOUR_STEPS = [
    {
        target: "#indicator-select",
        title: "Choose a category",
        text: "Start by picking a category, such as Employment, Trips, or Accommodations.",
        tip: "Tip: Compare inbound expenditures to inbound trips in India. What does that show about how expensive the country is?"
    },
    {
        target: "#options-select",
        title: "Choose a specific indicator",
        text: "Then narrow it down to a more specific indicator within that category.",
        tip: "Tip: Compare employment in railways to employment in water transportation in Indonesia. Is that what you would expect based on the geography of the country?"
    },
    {
        target: "#slider-container",
        title: "Pick a year",
        side: "left",
        text: "Drag the slider to see how the data changes over time.",
        tip: "Tip: Watch the region bars closely as you go from 2019 to 2020. How did COVID impact different regions differently?"
    },
    {
        target: "#year-label",
        title: "Dynamic label",
        side: "left",
        text: "Year and UN Tourism indicator update as you change selections.",
        tip: "The indicator listed here is the indicator label exactly as it appears in the UN Tourism Statisitcs database."
    },
    {
        target: "#map-section",
        title: "Interact with the map",
        text: "Hover over a country for details, scroll to zoom, drag to pan, and click a country to see its trend line.",
        tip: "Tip: Zoom into and click on the United Arab Emirates to look at how the capacity for accommodating guests in the country has increased over time. What does this say about its change in popularity as a tourism destination?"
    }
];

let tourIndex = 0;

/* Helper Functions */
function start_tour() {
    tourIndex = 0;
    document.getElementById("tour").hidden = false;
    show_tour_step();
}

function end_tour() {
    document.getElementById("tour").hidden = true;
    document.querySelectorAll(".tour-highlight")
        .forEach(el => el.classList.remove("tour-highlight"));
}

function show_tour_step() {
    const step = TOUR_STEPS[tourIndex];
    const card = document.getElementById("tour-card");

    document.querySelectorAll(".tour-highlight")
        .forEach(el => el.classList.remove("tour-highlight"));

    document.getElementById("tour-title").textContent = step.title;
    document.getElementById("tour-text").textContent = step.text;
    document.getElementById("tour-tip").textContent = step.tip;
    document.getElementById("tour-next").textContent =
        tourIndex === TOUR_STEPS.length - 1 ? "Done" : "Next";

    const target = document.querySelector(step.target);
    target.classList.add("tour-highlight");

    // Place the cards
    const dash = document.getElementById("dashboard").getBoundingClientRect();
    const r = target.getBoundingClientRect();
    const cardWidth = card.offsetWidth;
    const cardHeight = card.offsetHeight;

    let left = step.side === "left"
        ? r.left - dash.left - cardWidth - 12
        : r.right - dash.left + 12;
    let top = r.top - dash.top;

    card.style.left = left + "px";
    card.style.top = top + "px";
    card.scrollIntoView({block: "nearest"});
}

/* Start Instructions When Scrolled */
const dashboardObserver = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting) {
        dashboardObserver.disconnect();
        start_tour();
    }
}, {threshold: 0.6});
dashboardObserver.observe(document.getElementById("controls-section"));

document.getElementById("tour-next").addEventListener("click", () => {
    if (tourIndex === TOUR_STEPS.length - 1) {
        end_tour();
    } else {
        tourIndex++;
        show_tour_step();
    }
});
document.getElementById("tour-skip").addEventListener("click", end_tour);
document.getElementById("help-button").addEventListener("click", start_tour);
