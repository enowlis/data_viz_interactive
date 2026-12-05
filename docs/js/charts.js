/* Constants */
const mapWidth = 800, mapHeight = 600;
const barWidth = 800, barHeight = 300;
const legendWidth = 600, legendHeight = 15;

/* Indicator categories and their options */
const CATEGORIES = {
    "Employment": [
        {label: "Total", code: "EMPL_TOTL_TOTL_TOTL_TOTL_PRSN"},
        {label: "Accommodation", code: "EMPL_ACCM_HOTL_TOTL_TOTL_PRSN"},
        {label: "Food and beverage serving", code: "EMPL_FOOD_TOTL_TOTL_TOTL_PRSN"},
        {label: "Travel Agencies", code: "EMPL_AGCY_TOTL_TOTL_TOTL_PRSN"},
        {label: "Air", code: "EMPL_AIRT_TOTL_TOTL_TOTL_PRSN"},
        {label: "Cultural activities", code: "EMPL_CULT_TOTL_TOTL_TOTL_PRSN"},
        {label: "Railway", code: "EMPL_RAIL_TOTL_TOTL_TOTL_PRSN"},
        {label: "Road", code: "EMPL_ROAD_TOTL_TOTL_TOTL_PRSN"},
        {label: "Sports and recreational activities", code: "EMPL_SPRT_TOTL_TOTL_TOTL_PRSN"},
        {label: "Transport equipment rental", code: "EMPL_EQUP_TOTL_TOTL_TOTL_PRSN"},
        {label: "Water passenger transport", code: "EMPL_WATR_TOTL_TOTL_TOTL_PRSN"}
    ],
    "Expenditures": [
        {label: "Inbound", code: "INBD_EXPD_BPAY_TOTL_VSTR"},
        {label: "Outbound", code: "OUTB_EXPD_BPAY_TOTL_VSTR"}
    ],
    "Trips": [
        {label: "Inbound", code: "INBD_TRIP_TOTL_TOTL_VSTR"},
        {label: "Outbound", code: "OUTB_TRIP_TOTL_TOTL_VSTR"},
        {label: "Domestic", code: "DOMC_TRIP_TOTL_TOTL_VSTR"}
    ],
    "Accommodations": [
        {label: "Capacity (rooms)", code: "CPTY_ACCM_HOTL_ROOM"},
        {label: "Capacity (establishments)", code: "CPTY_ACCM_HOTL_ESTB"},
        {label: "Inbound (guests)", code: "INBD_ACCM_HOTL_GUES"},
        {label: "Inbound (overnights)", code: "INBD_ACCM_HOTL_NGHT"},
        {label: "Domestic (guests)", code: "DOMC_ACCM_HOTL_GUES"},
        {label: "Domestic (overnights)", code: "DOMC_ACCM_HOTL_NGHT"}
    ]
};

/* Global Map Constants */
const projection = d3
    .geoNaturalEarth1()
    .center([15, 0])
    .scale(212)
    .translate([mapWidth / 2, mapHeight / 2]);
const path = d3.geoPath().projection(projection);

/* Global Tooltip Constants */
const tooltip = d3
    .select("body")
    .append("div")
    .attr("class", "tooltip")
    .style("opacity", 0);

/* Helper Functions */
function create_fill_color(data) {
    const [minValue, maxValue] = d3.extent(
        data,
        d => +d.value
    );

    const colorScale = d3
        .scaleSequential()
        .domain([minValue, maxValue])
        .interpolator(d3.interpolateViridis);

    return colorScale;
}

function legend_set_up(data, indicator) {
    const [minValue, maxValue] = d3.extent(
        data,
        d => +d.value
    );
    const dollar_sign = ["INBD_EXPD_BPAY_TOTL_VSTR", "OUTB_EXPD_BPAY_TOTL_VSTR"].includes(indicator) ? "$" : "";

    // Create legend scale
    const legendScale = d3
        .scaleLinear()
        .domain([minValue, maxValue])
        .range([0, legendWidth]);

    // Create legend axis
    const legendAxis = d3
        .axisBottom(legendScale)
        .ticks(5)
        .tickFormat(d => dollar_sign + d3.format(",.0f")(d));

    return legendAxis
}

function region_counts(data) {
    return Array.from(
        d3.rollup(
            data,
            v => d3.sum(v, d => +d.value),
            d => d.region
        ),
        ([region, total]) => ({
            region,
            total
        })
    ).sort((a, b) => b.total - a.total);
}

function filter_data(data, indicator, year) {
    const mapNames = new Set(countriesData.map(d => d.properties.name));

    return data.filter(d =>
        d.indicator_code === indicator &&
        d.year === year &&
        mapNames.has(d.reporter_area_label)
    );
}

/* Function to Draw Map */
function draw_map(data, indicator, year) {
    // Filter observations
    const filteredData = filter_data(data, indicator, year);
    const unit = filteredData[0].unit;

    const [minValue, maxValue] = d3.extent(
        filteredData,
        d => +d.value
    );

    // Create country to value lookup
    const countryValues = new Map(
        filteredData.map(d => [
            d.reporter_area_label,
            +d.value
        ])
    );

    // Attach values to GeoJSON features
    countriesData.forEach(d => {
        d.properties.value =
            countryValues.get(d.properties.name);
    });

    // Build chart
    const svg_map = d3.select("#map").attr("viewBox", [0, 0, mapWidth, mapHeight]);
    const fill_colors = create_fill_color(filteredData);
    const legend_axis = legend_set_up(filteredData, indicator);
    const dollar_sign = ["INBD_EXPD_BPAY_TOTL_VSTR", "OUTB_EXPD_BPAY_TOTL_VSTR"].includes(indicator) ? "$" : "";

    svg_map.selectAll("*").remove();
    const mapGroup = svg_map.append("g").attr("class", "map-group");

    mapGroup.selectAll("path")
    .data(countriesData) //filteredData, d => d.state
    .join("path")
        .attr("d", path)
        .attr("fill", d =>
            d.properties.value != null
            ? fill_colors(d.properties.value)
            : "#ccc"
        )
        .attr("stroke", d => d.properties.name === SELECTED_COUNTRY ? "black" : "white")
        .attr("stroke-width", 0.5)

    // Tooltip functionality
    .on("mouseover", function(event, d) {
        tooltip.transition()
            .duration(200)
            .style("opacity", 0.9);

        tooltip.html(`
            <strong>${d.properties.name}</strong><br/>
            Value: ${d.properties.value ? dollar_sign + d3.format(",.0f")(d.properties.value) : "No data"}
        `)
        .style("left", (event.pageX + 10) + "px")
        .style("top", (event.pageY - 28) + "px");
    })

    .on("mouseout", function() {
        tooltip.transition()
            .duration(500)
            .style("opacity", 0);
    })

    // Click functionality
    .on("click", function(event, d) {
        SELECTED_COUNTRY = d.properties.name;
        update();
    });

    // Zoom functionality
    const zoom = d3.zoom()
        .extent([[0, 0], [mapWidth, mapHeight]])
        .translateExtent([[0, 0], [mapWidth, mapHeight]])
        .scaleExtent([1, 8])
        .on("zoom", zoomed);

    svg_map.call(zoom);
    svg_map.call(zoom.transform, currentTransform);

    function zoomed(event) {
        currentTransform = event.transform;
        mapGroup.attr("transform", currentTransform);
        mapGroup.selectAll("path")
            .attr("stroke-width", 0.5 / event.transform.k);
    }

    // Legend
    // Position legend
    const legend = svg_map
        .append("g")
        .attr(
            "transform",
            `translate(${mapWidth - legendWidth - 40}, ${mapHeight - 60})`
        );

    // Create gradient
    const defs = svg_map.append("defs");

    const gradient = defs
        .append("linearGradient")
        .attr("id", "legend-gradient")
        .attr("x1", "0%")
        .attr("x2", "100%")
        .attr("y1", "0%")
        .attr("y2", "0%");

    // Add gradient stops
    const stops = d3.range(0, 1.01, 0.1);

    stops.forEach(stop => {
        gradient
            .append("stop")
            .attr("offset", `${stop * 100}%`)
            .attr("stop-color", fill_colors(
                minValue + stop * (maxValue - minValue)
            ));
    });

    // Draw gradient rectangle
    legend
        .append("rect")
        .attr("width", legendWidth)
        .attr("height", legendHeight)
        .style("fill", "url(#legend-gradient)");

    // Draw axis
    legend
        .append("g")
        .attr("transform", `translate(0, ${legendHeight})`)
        .call(legend_axis);

    // Legend title
    legend
        .append("text")
        .attr("x", legendWidth / 2)
        .attr("y", -8)
        .attr("text-anchor", "middle")
        .style("font-size", "12pt")
        .text(unit);

    // No data legend
    const noData = svg_map
        .append("g")
        .attr("transform", `translate(${mapWidth- legendWidth - 40 - 110}, ${mapHeight - 60})`);

    noData
        .append("rect")
        .attr("width", legendHeight)
        .attr("height", legendHeight)
        .attr("fill", "#ccc");

    noData
        .append("text")
        .attr("x", legendHeight + 6)
        .attr("y", legendHeight / 2)
        .attr("dy", "0.35em")
        .style("font-size", "12pt")
        .text("No data");
}

/* Function to draw Bar */
function draw_bar(data, indicator, year) {
    // Filter observations
    const filteredData = filter_data(data, indicator, year);

    // Build chart
    const svg_bar = d3.select("#region_bar").attr("viewBox", [0, 0, barWidth, barHeight]);
    const region_data = region_counts(filteredData);

    // X scale (total values)
    const xScale = d3
        .scaleLinear()
        .domain([0, d3.max(region_data, d => d.total)])
        .nice()
        .range([170, barWidth - 80]);

    // Y scale (regions)
    const yScale = d3
        .scaleBand()
        .domain(region_data.map(d => d.region))
        .range([0, barHeight])
        .padding(0.2);

    // Draw bars
    svg_bar.selectAll("*").remove();
    svg_bar.selectAll(".bar")
        .data(region_data)
        .join("rect")
        .attr("class", "bar")
        .attr("x", xScale(0))
        .attr("y", d => yScale(d.region))
        .attr("width", d => xScale(d.total) - xScale(0))
        .attr("height", yScale.bandwidth())
        .attr("fill", "steelblue");

    // Region labels
    svg_bar
        .append("g")
        .attr("transform", "translate(170, 0)")
        .call(d3.axisLeft(yScale));

    // Data values
    svg_bar.selectAll(".bar-label")
        .data(region_data)
        .join("text")
        .attr("class", "bar-label")
        .attr("x", d => xScale(d.total) + 5)
        .attr("y", d => yScale(d.region) + yScale.bandwidth() / 2)
        .attr("dy", "0.35em")
        .text(d => d3.format(",.0f")(d.total));
}

/* Function to draw line chart */
function draw_line(data, indicator, year, country) {
    // Filter observations
    const countryData = data
    .filter(
        d =>
        d.indicator_code === indicator &&
        d.reporter_area_label === country &&
        d.value != null)
    .sort((a, b) => +a.year - +b.year);
    const svg_line = d3.select("#line_chart").attr("viewBox", [0, 0, barWidth, barHeight]);
    svg_line.selectAll("*").remove();

    // Nothing to draw
    if (countryData.length === 0) {
        svg_line.append("text")
            .attr("x", barWidth / 2)
            .attr("y", barHeight / 2)
            .attr("text-anchor", "middle")
            .text(country ? "This country has no data for the selected indicator" : "");
        return;
    }

    // Build chart
    // Y scale (values)
    const dollar_sign = ["INBD_EXPD_BPAY_TOTL_VSTR", "OUTB_EXPD_BPAY_TOTL_VSTR"].includes(indicator) ? "$" : "";
    const yScale = d3
        .scaleLinear()
        .domain([0, d3.max(countryData, d => +d.value)])
        .nice()
        .range([barHeight - 25, 25]);

    // X scale (years)
    const xScale = d3
        .scaleLinear()
        .domain(d3.extent(countryData, d => +d.year))
        .range([110, barWidth - 20]);

    // Axes
    svg_line.append("g")
        .attr("transform", `translate(0, ${barHeight - 25})`)
        .call(d3.axisBottom(xScale)
            .ticks(Math.min(countryData.length, 8))
            .tickFormat(d3.format("d")));

    svg_line.append("g")
        .attr("transform", `translate(110, 0)`)
        .call(d3.axisLeft(yScale)
            .ticks(5)
            .tickFormat(d => dollar_sign + d3.format(",.0f")(d)));

    const unit = countryData[0].unit;
    svg_line.append("text")
        .attr("transform", "rotate(-90)")
        .attr("x", -(barHeight - 25) / 2)
        .attr("y", 0)
        .attr("text-anchor", "middle")
        .style("font-size", "12pt")
        .text(unit);

        const line = d3.line()
            .x(d => xScale(+d.year))
            .y(d => yScale(+d.value));

        // Draw line
        svg_line.append("path")
            .datum(countryData)
            .attr("fill", "none")
            .attr("stroke", "steelblue")
            .attr("stroke-width", 2)
            .attr("d", line);

        // Points highlighting current year
        svg_line.selectAll(".point")
            .data(countryData)
            .join("circle")
            .attr("class", "point")
            .attr("cx", d => xScale(+d.year))
            .attr("cy", d => yScale(+d.value))
            .attr("r", d => +d.year === year ? 5 : 3)
            .attr("fill", d => +d.year === year ? "orange" : "steelblue");
}

/* Load Data and Draw Map */
let SELECTED_YEAR = 2019;
let SELECTED_CATEGORY = "Trips";
let SELECTED_INDICATOR = CATEGORIES[SELECTED_CATEGORY][0].code;
let SELECTED_COUNTRY = "Mexico"
let FIRST_YEAR = 2000, LAST_YEAR = 2023;
let currentTransform = d3.zoomIdentity;
let tourismData = null;
let countriesData = null;

function render_options() {
    d3.select("#options-select")
        .selectAll("option")
        .data(CATEGORIES[SELECTED_CATEGORY])
        .join("option")
            .attr("value", d => d.code)
            .text(d => d.label)
            .property("selected", d => d.code === SELECTED_INDICATOR);
}

function update_slider_range() {
    const years = tourismData
        .filter(d => d.indicator_code === SELECTED_INDICATOR && d.value != null)
        .map(d => +d.year);

    [FIRST_YEAR, LAST_YEAR] = d3.extent(years);

    // Keep the selected year inside the new range
    SELECTED_YEAR = Math.max(FIRST_YEAR, Math.min(LAST_YEAR, SELECTED_YEAR));

    d3.select("#slider")
        .attr("min", FIRST_YEAR)
        .attr("max", LAST_YEAR)
        .property("value", SELECTED_YEAR);

    d3.select("#min-year-label").text(FIRST_YEAR);
    d3.select("#max-year-label").text(LAST_YEAR);
}

function update() {
    draw_map(tourismData, SELECTED_INDICATOR, SELECTED_YEAR);
    draw_bar(tourismData, SELECTED_INDICATOR, SELECTED_YEAR);
    draw_line(tourismData, SELECTED_INDICATOR, SELECTED_YEAR, SELECTED_COUNTRY);

    d3.select("#year-text").text(SELECTED_YEAR);
    d3.select("#country-text").text(`${SELECTED_COUNTRY} Over Time`);
    const indicatorRow = tourismData.find(d => d.indicator_code === SELECTED_INDICATOR);
    d3.select("#indicator-text").text(indicatorRow ? indicatorRow.indicator_label : "");
}

Promise.all([
d3.json("https://cdn.jsdelivr.net/npm/world-atlas@2/countries-50m.json"),
d3.json("data/compiled_tourism_data.json")
]).then(([map_data, value_data]) => {
    countriesData = topojson.feature(
        map_data,
        map_data.objects.countries
        ).features.filter(d => d.properties.name !== "Antarctica");

    tourismData = value_data;

    update_slider_range();
    d3.select("#slider")
        .on("input", function() {
            SELECTED_YEAR = +this.value;
            update();
        })

    d3.select("#indicator-select")
        .selectAll("option")
        .data(Object.keys(CATEGORIES))
        .join("option")
            .attr("value", d => d)
            .text(d => d)
            .property("selected", d => d === SELECTED_CATEGORY);

    d3.select("#indicator-select")
        .on("change", function() {
            SELECTED_CATEGORY = this.value;
            SELECTED_INDICATOR = CATEGORIES[SELECTED_CATEGORY][0].code;
            render_options();
            update_slider_range();
            update();
        });

    d3.select("#options-select")
        .on("change", function() {
            SELECTED_INDICATOR = this.value;
            update_slider_range();
            update();
        });

    render_options();
    update();
});
