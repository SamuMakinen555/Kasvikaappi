// ThingSpeak-kanavan tiedot
const CHANNEL_ID = "3615507";
const READ_API_KEY = "DTP4SGQNPAMEVQY2";

// Mittausten raja-arvot
const MIN_TEMP = 20;
const MAX_TEMP = 26;

const MIN_HUMIDITY = 70;
const MAX_HUMIDITY = 90;

// Haetaan viimeisin mittaus ThingSpeakistä
async function fetchData() {
    try {
        const url =
            `https://api.thingspeak.com/channels/${CHANNEL_ID}/feeds.json?api_key=${READ_API_KEY}&results=20`;

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Tietojen hakeminen epäonnistui.");
        }

        const data = await response.json();

        if (!data.feeds || data.feeds.length === 0) {
            throw new Error("Mittausdataa ei löytynyt.");
        }

        const latestMeasurement = data.feeds[data.feeds.length - 1];

        const temperature = parseFloat(latestMeasurement.field1);
        const humidity = parseFloat(latestMeasurement.field2);

        if (!Number.isFinite(temperature) ||
            !Number.isFinite(humidity)) {
            throw new Error("Mittausarvot eivät ole kelvollisia.");
        }

        drawCharts(data.feeds);

        // Päivitetään mittausarvot sivulle
        document.getElementById("temperature").textContent =
            temperature.toFixed(1) + " °C";

        document.getElementById("humidity").textContent =
            humidity.toFixed(1) + " %";

        // Näytetään viimeisimmän mittauksen ajankohta
        const measurementDate = new Date(latestMeasurement.created_at);

        document.getElementById("last-update").textContent =
            "Viimeisin mittaus: " +
            measurementDate.toLocaleString("fi-FI");

        // Tarkistetaan raja-arvot
        checkLimits(temperature, humidity);

    } catch (error) {
        console.error("Virhe:", error);

        document.getElementById("status").textContent =
            "Tietojen hakeminen epäonnistui";

        document.getElementById("warning").textContent =
            error.message;
    }
}

// Tarkistetaan, ovatko mittausarvot sallituissa rajoissa
function checkLimits(temperature, humidity) {
    const warnings = [];

    if (temperature < MIN_TEMP) {
        warnings.push("Lämpötila on liian alhainen!");
    }

    if (temperature > MAX_TEMP) {
        warnings.push("Lämpötila on liian korkea!");
    }

    if (humidity < MIN_HUMIDITY) {
        warnings.push("Ilmankosteus on liian alhainen!");
    }

    if (humidity > MAX_HUMIDITY) {
        warnings.push("Ilmankosteus on liian korkea!");
    }

    const statusElement = document.getElementById("status");
    const warningElement = document.getElementById("warning");

    const statusBox = document.getElementById("status-box");

    if (warnings.length > 0) {
        statusElement.textContent = "VAROITUS: Tarkista olosuhteet!";
        warningElement.textContent = warnings.join(" ");

        statusBox.className = "status-warning";
    } else {
        statusElement.textContent = "Olosuhteet ovat normaalit.";
        warningElement.textContent = "";

        statusBox.className = "status-normal";
    }
}


// Piirretään mittaushistorian kuvaajat

function drawCharts(feeds) {

    const validFeeds = feeds.filter(feed =>
        feed.created_at &&
        Number.isFinite(parseFloat(feed.field1)) &&
        Number.isFinite(parseFloat(feed.field2))
    );

    // Lämpötilan kuvaaja
    const temperatureData =
        new google.visualization.DataTable();

    temperatureData.addColumn("datetime", "Aika");
    temperatureData.addColumn("number", "Lämpötila (°C)");
    temperatureData.addColumn("number", "Alaraja (20 °C)");
    temperatureData.addColumn("number", "Yläraja (26 °C)");

    // Ilmankosteuden kuvaaja
    const humidityData =
        new google.visualization.DataTable();

    humidityData.addColumn("datetime", "Aika");
    humidityData.addColumn("number", "Ilmankosteus (%)");
    humidityData.addColumn("number", "Alaraja (70 %)");
    humidityData.addColumn("number", "Yläraja (90 %)");

    validFeeds.forEach(feed => {
        const date = new Date(feed.created_at);

        temperatureData.addRow([
            date,
            parseFloat(feed.field1),
            20,
            26
        ]);

        humidityData.addRow([
            date,
            parseFloat(feed.field2),
            70,
            90
        ]);
    });

    const commonOptions = {
        legend: { position: "bottom" },
        chartArea: {
            width: "85%",
            height: "70%"
        },
        hAxis: {
            title: "Mittausaika",
            format: "d.M. HH:mm"
        },
        backgroundColor: "transparent",
        series: {
            0: { lineWidth: 3 },
            1: { lineDashStyle: [5, 3], lineWidth: 2 },
            2: { lineDashStyle: [5, 3], lineWidth: 2 }
        }
    };

    // Lämpötilan kuvaaja
    const temperatureChart =
        new google.visualization.LineChart(
            document.getElementById("temperature-chart")
        );

    temperatureChart.draw(temperatureData, {
        ...commonOptions,
        colors: ["#40916c", "#d97706", "#d97706"],
        vAxis: {
            title: "Lämpötila (°C)"
        }
    });

    // Ilmankosteuden kuvaaja
    const humidityChart =
        new google.visualization.LineChart(
            document.getElementById("humidity-chart")
        );

    humidityChart.draw(humidityData, {
        ...commonOptions,
        colors: ["#6a1275", "#d97706", "#d97706"],
        vAxis: {
            title: "Ilmankosteus (%)",
            minValue: 0,
            maxValue: 100
        }
    });
}


// Ladataan Google Charts ja käynnistetään mittaustietojen haku
google.charts.load("current", {
    packages: ["corechart"]
});

google.charts.setOnLoadCallback(() => {
    fetchData();
    setInterval(fetchData, 20000);
});
