// Function to load TIPI data
async function loadTIPIData() {
    try {
        const response = await fetch('./data/tc_tourism_industry_performance_index.csv?' + Math.random());
        const csvText = await response.text();
        const rows = csvText.split('\n').filter(r => r.trim()).map(r => r.replace(/"/g, '').split(','));
        const data = rows.slice(1)
            .filter(r => r.length >= 2 && r[0].trim())
            .map(r => ({ year: parseInt(r[0]), value: parseFloat(r[1]) }))
            .filter(r => !isNaN(r.year) && !isNaN(r.value))
            .sort((a, b) => a.year - b.year);
        const latest = data[data.length - 1];
        const prev = data[data.length - 2];
        const pctChange = prev ? ((latest.value - prev.value) / prev.value) * 100 : 0;
        return {
            monthYear: latest.year.toString(),
            ytdTotal: latest.value,
            ytdPercentageChange: pctChange,
            yearlyData: data.map(d => ({ year: d.year, value: d.value }))
        };
    } catch (error) {
        console.error('Error loading TIPI data:', error);
        return null;
    }
}

// Function to load Resident Perceptions of Tourism survey data (biennial survey)
async function loadResidentPerceptionsData() {
    try {
        const response = await fetch('./data/tc_resident_perceptions_of_tourism.csv?' + Math.random());
        const csvText = await response.text();
        // Columns: survey_year, category, indicator, measure, pct (whole numbers, as published)
        const rows = csvText.split('\n').filter(r => r.trim()).map(r => r.replace(/"/g, '').split(','));
        const data = rows.slice(1)
            .filter(r => r[2] === 'Tourism is good for the Yukon overall')
            .map(r => ({ year: parseInt(r[0]), value: parseInt(r[4]) }))
            .filter(r => !isNaN(r.year) && !isNaN(r.value))
            .sort((a, b) => a.year - b.year);
        const latest = data[data.length - 1];
        const prev = data[data.length - 2];
        // Change is in percentage points vs. the previous survey wave, not y/y
        const ptsChange = prev ? latest.value - prev.value : 0;
        return {
            monthYear: latest.year.toString(),
            ytdTotal: latest.value,
            ytdPercentageChange: ptsChange,
            changeLabel: prev
                ? `${ptsChange < 0 ? '-' : '+'}${Math.abs(ptsChange)} ${Math.abs(ptsChange) === 1 ? 'pt' : 'pts'} vs ${prev.year}`
                : '',
            target: 80, // Yukon Tourism Development Strategy goal: 80% of Yukoners positive about tourism
            yearlyData: data.map(d => ({ year: d.year, value: d.value }))
        };
    } catch (error) {
        console.error('Error loading Resident Perceptions data:', error);
        return null;
    }
}

// Function to load and parse CSV data
async function loadAirportData() {
    try {
        const response = await fetch('./data/vw_kpi_air_arrivals_ytd_summary.csv?' + Math.random());
        const csvText = await response.text();
        const rows = csvText.split('\n').map(row => row.replace(/"/g, '')).map(row => row.split(','));
        const data = rows.slice(1).filter(row => row.length > 1);

        // Get the most recent row (last row in the CSV)
        const mostRecent = data[data.length - 1];
        const date = new Date(mostRecent[0]);

        return {
            monthYear: date.toLocaleString('default', { month: 'long', year: 'numeric', timeZone: 'UTC' }),
            ytdTotal: parseInt(mostRecent[6]),
            ytdPercentageChange: parseFloat(mostRecent[8]),
            monthlyData: data.map(row => ({
                date: new Date(row[0]),
                value: parseInt(row[3])
            }))
        };
    } catch (error) {
        console.error('Error loading data:', error);
        return null;
    }
}

async function loadIntlTravelersData() {
    try {
        const response = await fetch('./data/vw_kpi_intl_travellers_entering_canada_ytd_summary.csv?' + Math.random());
        const csvText = await response.text();

        const rows = csvText.split('\n')
            .filter(row => row.trim())
            .map(row => row.replace(/"/g, ''))
            .map(row => row.split(','));

        const headers = rows[0]; // Capture headers just in case

        // Filter for rows where location is "Yukon"
        const yukonRows = rows.slice(1).filter(row => row[3] === 'Yukon');

        // Convert to structured objects
        const data = yukonRows.map(row => ({
            date: new Date(row[0]),
            monthlyTotal: parseFloat(row[4]) || 0,
            ytdTotal: parseFloat(row[7]) || 0,
            ytdChange: parseFloat(row[9]) || 0,
        }));

        // Sort by date descending to get the most recent first
        data.sort((a, b) => b.date - a.date);

        const mostRecent = data[0];

        return {
            monthYear: mostRecent.date.toLocaleString('default', { month: 'long', year: 'numeric', timeZone: 'UTC' }),
            ytdTotal: mostRecent.ytdTotal,
            ytdPercentageChange: mostRecent.ytdChange,
            monthlyData: data
                .sort((a, b) => a.date - b.date) // sort ascending for chart
                .map(item => ({
                    date: item.date,
                    value: item.monthlyTotal
                }))
        };
    } catch (error) {
        console.error('Error loading international travelers data:', error);
        return null;
    }
}

// Function to load spending data
async function loadSpendingData() {
    try {
        const response = await fetch('./data/vw_kpi_tc_revenue_estimates_revised.csv?' + Math.random());
        const csvText = await response.text();
        const rows = csvText.split('\n')
            .filter(row => row.trim()) // Remove empty lines
            .map(row => row.replace(/^"|"$/g, '')) // Remove surrounding quotes
            .map(row => row.split(',').map(cell => cell.replace(/^"|"$/g, ''))); // Remove quotes from cells

        // Remove header row and ensure all rows are complete
        const data = rows.slice(1)
            .filter(row => row.length >= 6 && row[0].trim() && !isNaN(parseFloat(row[1])))
            .map(row => ({
                year: parseInt(row[0]),
                value: parseFloat(row[1]),
                low: row[2] ? parseFloat(row[2]) : null,
                high: row[3] ? parseFloat(row[3]) : null,
                type: row[4] === 'Actual' ? 'Actual revenue' : row[4] === 'Estimate' ? 'Estimated revenue' : row[4],
                updated: new Date(row[7]).toLocaleString('default', { month: 'long', year: 'numeric', timeZone: 'UTC' }),
                percentChange: row[6] ? parseFloat(row[6]) : null
            }))
            .filter(row => row.type === 'Estimated revenue' || row.type === 'Actual revenue' || row.type === 'Forecast')
            .sort((a, b) => b.year - a.year);  // Sort by year descending
        // Get the most recent row
        const mostRecent = data[0];

        const sortedData = data.sort((a, b) => a.year - b.year);
        return {
            year: mostRecent.year,
            monthYear: mostRecent.updated,
            ytdTotal: mostRecent.value * 1000000,
            ytdLow: mostRecent.low,
            ytdHigh: mostRecent.high,
            ytdPercentageChange: mostRecent.percentChange,
            yearlyData: sortedData,
            mediumData: sortedData.filter(d => d.year <= 2022).map(d => ({ year: d.year, value: d.value })),
            highData: sortedData.filter(d => d.year >= 2022).map(d => ({ year: d.year, value: d.high !== null ? d.high : d.value })),
            lowData: sortedData.filter(d => d.year >= 2022).map(d => ({ year: d.year, value: d.low !== null ? d.low : d.value }))
        };
    } catch (error) {
        console.error('Error loading spending data:', error);
        return null;
    }
}


async function loadVisitorSpendingData() {
    try {
        const response = await fetch('./data/vw_kpi_moneris_total_spending_ytd_summary.csv?' + Math.random());
        const csvText = await response.text();
        const rows = csvText.split('\n').map(row => row.replace(/"/g, '')).map(row => row.split(','));
        const data = rows.slice(1).filter(row => row.length > 1 && row[0].trim());

        // Get the most recent row (last row in the CSV)
        const mostRecent = data[data.length - 1];
        const date = new Date(mostRecent[0]);

        return {
            monthYear: date.toLocaleString('default', { month: 'long', year: 'numeric', timeZone: 'UTC' }),
            ytdTotal: '$' + (parseFloat(mostRecent[6]) / 1000000).toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + 'M CAD',
            ytdPercentageChange: mostRecent[8] ? parseFloat(mostRecent[8]) : null,
            monthlyData: data.map(row => ({
                date: new Date(row[0]),
                value: parseInt(row[3])
            }))
        };
    } catch (error) {
        console.error('Error loading data:', error);
        return null;
    }
}



// Function to load Estimated visitors data
async function loadEstimatedVisitorsData() {
    try {
        const response = await fetch('./data/vw_tc_vis_estimates_summary_2026.csv?' + Math.random());
        const csvText = await response.text();

        const rows = csvText
            .split('\n')
            .filter(row => row.trim())
            .map(row => row.replace(/"/g, '').split(','));

        const data = rows.slice(1)
            .map(r => ({
                year: parseInt(r[0]),
                visitors: parseInt(r[1]),
                percentageChange: parseFloat(r[2]),
                vs2019Change: parseFloat(r[3])
            }))
            .sort((a, b) => a.year - b.year);

        const mostRecent = data[data.length - 1];

        return {
            monthYear: mostRecent.year.toString(),       // KPI header
            ytdTotal: mostRecent.visitors,            // Use “including Yukoners”
            ytdPercentageChange: mostRecent.percentageChange,

            yearlyData: data.map(d => ({
                year: d.year,
                value: d.visitors
            }))
        };
    } catch (error) {
        console.error('Error loading Estimated visitors (yearly) data:', error);
        return null;
    }
}


// Function to load occupancy rate data
async function loadOccupancyData() {
    try {
        const response = await fetch('./data/vw_kpi_cbre_occupancy_rate_ytd_summary.csv?' + Math.random());
        const csvText = await response.text();
        const rows = csvText.split('\n')
            .filter(row => row.trim()) // Remove empty lines
            .map(row => row.replace(/"/g, ''))
            .map(row => row.split(','));

        // Remove header row and ensure all rows are complete
        const data = rows.slice(1)
            .filter(row => row.length > 1 && row[0].trim())
            .map(row => ({
                date: new Date(row[0]),
                value: parseFloat(row[3]),  // monthly_avg_occupancy_rate
                year: parseInt(row[1]),
                month: parseInt(row[2])
            }))
            .sort((a, b) => b.date - a.date);  // Sort by date descending

        // Get the most recent row
        const mostRecent = data[0];
        const ytdAverage = parseFloat(rows.find(row =>
            row[1] === mostRecent.year.toString() &&
            row[2] === mostRecent.month.toString()
        )[3]); // monthly_avg_occupancy_rate

        return {
            monthYear: mostRecent.date.toLocaleString('default', { month: 'long', year: 'numeric', timeZone: 'UTC' }),
            ytdTotal: ytdAverage,  // Using average instead of total
            ytdPercentageChange: parseFloat(rows.find(row =>
                row[1] === mostRecent.year.toString() &&
                row[2] === mostRecent.month.toString()
            )[5]),
            monthlyData: data
                .sort((a, b) => a.date - b.date)  // Sort ascending for chart data
        };
    } catch (error) {
        console.error('Error loading occupancy rate data:', error);
        return null;
    }
}

// Function to load daily room rate data
async function loadRoomRateData() {
    try {
        const response = await fetch('./data/vw_kpi_cbre_avg_daily_room_rate_ytd_summary.csv?' + Math.random());
        const csvText = await response.text();
        const rows = csvText.split('\n')
            .filter(row => row.trim())
            .map(row => row.replace(/"/g, ''))
            .map(row => row.split(','));

        const data = rows.slice(1)
            .filter(row => row.length > 1 && row[0].trim())
            .map(row => ({
                date: new Date(row[0]),
                value: formatCurrency(parseFloat(row[3])),  // monthly_avg_daily_room_rate
                year: parseInt(row[1]),
                month: parseInt(row[2])
            }))
            .sort((a, b) => b.date - a.date);

        const mostRecent = data[0];
        const ytdAverage = parseFloat(rows.find(row =>
            row[1] === mostRecent.year.toString() &&
            row[2] === mostRecent.month.toString()
        )[3]); // ytd_avg_daily_room_rate

        return {
            monthYear: mostRecent.date.toLocaleString('default', { month: 'long', year: 'numeric', timeZone: 'UTC' }),
            ytdTotal: formatCurrency(ytdAverage),
            ytdPercentageChange: parseFloat(rows.find(row =>
                row[1] === mostRecent.year.toString() &&
                row[2] === mostRecent.month.toString()
            )[5]),
            monthlyData: data.sort((a, b) => a.date - b.date)
        };
    } catch (error) {
        console.error('Error loading room rate data:', error);
        return null;
    }
}

// Function to load revenue per room data
async function loadRevenuePerRoomData() {
    try {
        const response = await fetch('./data/vw_kpi_cbre_revpar_ytd_summary.csv?' + Math.random());
        const csvText = await response.text();
        const rows = csvText.split('\n')
            .filter(row => row.trim())
            .map(row => row.replace(/"/g, ''))
            .map(row => row.split(','));

        const data = rows.slice(1)
            .filter(row => row.length > 1 && row[0].trim())
            .map(row => ({
                date: new Date(row[0]),
                value: parseFloat(row[3]),  // monthly_avg_revpar
                year: parseInt(row[1]),
                month: parseInt(row[2])
            }))
            .sort((a, b) => b.date - a.date);

        const mostRecent = data[0];
        const ytdAverage = parseFloat(rows.find(row =>
            row[1] === mostRecent.year.toString() &&
            row[2] === mostRecent.month.toString()
        )[3]); // ytd_avg_revpar

        return {
            monthYear: mostRecent.date.toLocaleString('default', { month: 'long', year: 'numeric', timeZone: 'UTC' }),
            ytdTotal: formatCurrency(ytdAverage),
            ytdPercentageChange: parseFloat(rows.find(row =>
                row[1] === mostRecent.year.toString() &&
                row[2] === mostRecent.month.toString()
            )[5]),
            monthlyData: data.sort((a, b) => a.date - b.date)
        };
    } catch (error) {
        console.error('Error loading revenue per room data:', error);
        return null;
    }
}

// Function to load VIC visitors data
async function loadVICVisitorsData() {
    try {
        const response = await fetch('./data/vw_kpi_vic_visitors_ytd_summary.csv?' + Math.random());
        const csvText = await response.text();
        const rows = csvText.split('\n')
            .filter(row => row.trim())
            .map(row => row.replace(/"/g, ''))
            .map(row => row.split(','));

        const data = rows.slice(1)
            .filter(row => row.length > 1 && row[0].trim())
            .map(row => ({
                date: new Date(row[0]),
                value: parseFloat(row[3]),  // monthly_avg_vic_visitors
                year: parseInt(row[1]),
                month: parseInt(row[2])
            }))
            .sort((a, b) => b.date - a.date);

        const mostRecent = data[0];
        const ytdAverage = parseFloat(rows.find(row =>
            row[1] === mostRecent.year.toString() &&
            row[2] === mostRecent.month.toString()
        )[6]); // ytd_avg_vic_visitors

        return {
            monthYear: mostRecent.date.toLocaleString('default', { month: 'long', year: 'numeric', timeZone: 'UTC' }),
            ytdTotal: ytdAverage,
            ytdPercentageChange: parseFloat(rows.find(row =>
                row[1] === mostRecent.year.toString() &&
                row[2] === mostRecent.month.toString()
            )[8]),
            monthlyData: data.sort((a, b) => a.date - b.date)
        };
    } catch (error) {
        console.error('Error loading VIC visitors data:', error);
        return null;
    }
}

// Function to load highway counts data
async function loadHighwayCountsData() {
    try {
        const response = await fetch('./data/vw_kpi_wlws_highway_counts_ytd_summary.csv?' + Math.random());
        const csvText = await response.text();
        const rows = csvText.split('\n')
            .filter(row => row.trim())
            .map(row => row.replace(/"/g, ''))
            .map(row => row.split(','));

        const data = rows.slice(1)
            .filter(row => row.length > 1 && row[0].trim())
            .map(row => ({
                date: new Date(row[0]),
                value: parseFloat(row[3]),  // monthly_avg_highway_counts
                year: parseInt(row[1]),
                month: parseInt(row[2])
            }))
            .sort((a, b) => b.date - a.date);

        const mostRecent = data[0];
        const ytdAverage = parseFloat(rows.find(row =>
            row[1] === mostRecent.year.toString() &&
            row[2] === mostRecent.month.toString()
        )[6]); // ytd_avg_highway_counts

        return {
            monthYear: mostRecent.date.toLocaleString('default', { month: 'long', year: 'numeric', timeZone: 'UTC' }),
            ytdTotal: ytdAverage,
            ytdPercentageChange: parseFloat(rows.find(row =>
                row[1] === mostRecent.year.toString() &&
                row[2] === mostRecent.month.toString()
            )[8]),
            monthlyData: data.sort((a, b) => a.date - b.date)
        };
    } catch (error) {
        console.error('Error loading highway counts data:', error);
        return null;
    }
}

// Load STR Occupancy rate Data
async function loadSTROccupancyData() {
    try {
        const response = await fetch('./data/vw_kpi_str_occupancy_ytd_summary.csv?' + Math.random());
        const csvText = await response.text();
        const rows = csvText.split('\n').map(row => row.replace(/"/g, '')).map(row => row.split(','));
        const data = rows.slice(1).filter(row => row.length > 1);

        // Get the most recent row
        const mostRecent = data[data.length - 1];
        const date = new Date(mostRecent[0]);

        return {
            monthYear: date.toLocaleString('default', { month: 'long', year: 'numeric', timeZone: 'UTC' }),
            ytdTotal: parseFloat(mostRecent[3]),
            ytdPercentageChange: parseFloat(mostRecent[5]),
            monthlyData: data.map(row => ({
                date: new Date(row[0]),
                value: parseFloat(row[3])
            }))
        };
    } catch (error) {
        console.error('Error loading STR Occupancy data:', error);
        return null;
    }
}

// Load STR Average Daily Rate Data
async function loadSTRADRData() {
    try {
        const response = await fetch('./data/vw_kpi_str_adr_ytd_summary.csv?' + Math.random());
        const csvText = await response.text();
        const rows = csvText.split('\n').map(row => row.replace(/"/g, '')).map(row => row.split(','));
        const data = rows.slice(1).filter(row => row.length > 1);

        // Get the most recent row
        const mostRecent = data[data.length - 1];
        const date = new Date(mostRecent[0]);

        return {
            monthYear: date.toLocaleString('default', { month: 'long', year: 'numeric', timeZone: 'UTC' }),
            ytdTotal: formatCurrency(parseFloat(mostRecent[3])),
            ytdPercentageChange: parseFloat(mostRecent[5]),
            monthlyData: data.map(row => ({
                date: new Date(row[0]),
                value: parseFloat(row[3])
            }))
        };
    } catch (error) {
        console.error('Error loading STR ADR data:', error);
        return null;
    }
}

// Load STR RevPAR Data
async function loadSTRRevPARData() {
    try {
        const response = await fetch('./data/vw_kpi_str_revpar_ytd_summary.csv?' + Math.random());
        const csvText = await response.text();
        const rows = csvText.split('\n').map(row => row.replace(/"/g, '')).map(row => row.split(','));
        const data = rows.slice(1).filter(row => row.length > 1);

        // Get the most recent row
        const mostRecent = data[data.length - 1];
        const date = new Date(mostRecent[0]);

        return {
            monthYear: date.toLocaleString('default', { month: 'long', year: 'numeric', timeZone: 'UTC' }),
            ytdTotal: formatCurrency(parseFloat(mostRecent[3])),
            ytdPercentageChange: parseFloat(mostRecent[5]),
            monthlyData: data.map(row => ({
                date: new Date(row[0]),
                value: parseFloat(row[3])
            }))
        };
    } catch (error) {
        console.error('Error loading STR RevPAR data:', error);
        return null;
    }
}

// Function to load PC Visitor Data
async function loadPCVisitorData() {
    try {
        const response = await fetch('./data/vw_kpi_pc_site_visitation_ytd_summary.csv?' + Math.random());
        const csvText = await response.text();
        const rows = csvText.split('\n').map(row => row.replace(/"/g, '')).map(row => row.split(','));
        const headers = rows[0];
        const data = rows.slice(1).filter(row => row.length > 1);

        // Filter for rows where site is 'all'
        const allSiteData = data.filter(row => row[3].toLowerCase().trim() === 'all');

        // Get the most recent row from filtered data
        const mostRecent = allSiteData[allSiteData.length - 1];
        const date = new Date(mostRecent[0]);

        return {
            monthYear: date.toLocaleString('default', { month: 'long', year: 'numeric', timeZone: 'UTC' }),
            ytdTotal: parseFloat(mostRecent[7]),  // ytd_total column
            ytdPercentageChange: parseFloat(mostRecent[9]),  // ytd_percentage_difference column
            monthlyData: allSiteData.map(row => ({
                date: new Date(row[0]),
                value: parseFloat(row[4])  // monthly_total column
            }))
        };
    } catch (error) {
        console.error('Error loading PC Site Visitation data:', error);
        return null;
    }
}

// Function to load Campground Visitor Data
async function loadCampgroundVisitorData() {
    try {
        const response = await fetch('./data/vw_kpi_env_campground_visitors_ytd_summary.csv?' + Math.random());
        const csvText = await response.text();
        const rows = csvText.split('\n').map(row => row.replace(/"/g, '')).map(row => row.split(','));
        const headers = rows[0];
        const data = rows.slice(1).filter(row => row.length > 1);

        // Filter for rows where site is 'all'
        const allSiteData = data;

        // Sort data by ref_date (column 0) in ascending order
        const sortedData = allSiteData.sort((a, b) => new Date(a[0]) - new Date(b[0]));

        // Get the most recent row from sorted data
        const mostRecent = sortedData[sortedData.length - 1];
        const date = new Date(mostRecent[0]);

        return {
            monthYear: date.toLocaleString('default', { month: 'long', year: 'numeric', timeZone: 'UTC' }),
            ytdTotal: parseFloat(mostRecent[6]),  // ytd_total column
            ytdPercentageChange: parseFloat(mostRecent[8]),  // ytd_percentage_difference column
            monthlyData: allSiteData.map(row => ({
                date: new Date(row[0]),
                value: parseFloat(row[3])  // monthly_total column
            }))
        };
    } catch (error) {
        console.error('Error loading Campground Site Visitation data:', error);
        return null;
    }
}

// Function to load SC Fuel Prices
//removed by request
/*async function loadFuelPrices() {
    try {
        const response = await fetch('./data/vw_kpi_sc_gas_prices_ytd_summary.csv?'+Math.random());
        const csvText = await response.text();
        const rows = csvText.split('\n').map(row => row.replace(/"/g, '')).map(row => row.split(','));
        const data = rows.slice(1).filter(row => row.length > 1);
        
        // Get the most recent row
        const mostRecent = data[data.length - 1];
        const date = new Date(mostRecent[0]);
        
        return {
            monthYear: date.toLocaleString('default', { month: 'long', year: 'numeric', timeZone:'UTC' }),
            ytdTotal: parseFloat(mostRecent[6]) + (' c/L'),  
            ytdPercentageChange: parseFloat(mostRecent[8]),  
            monthlyData: data.map(row => ({
                date: new Date(row[0]),
                value: parseFloat(row[1])
            }))
        };
    } catch (error) {
        console.error('Error loading Fuel Prices data:', error);
        return null;
    }
}*/

// Function to load Accommodation Employment
async function loadAccommodationEmployment() {
    try {
        const response = await fetch('./data/vw_kpi_economic_accommodation_and_food_employment.csv?' + Math.random());
        const csvText = await response.text();
        const rows = csvText.split('\n').map(row => row.replace(/"/g, '')).map(row => row.split(','));
        const data = rows.slice(1).filter(row => row.length > 1);

        // Get the most recent row
        const mostRecent = data[data.length - 1];
        const date = new Date(mostRecent[0]);

        return {
            monthYear: date.toLocaleString('default', { month: 'long', year: 'numeric', timeZone: 'UTC' }),
            ytdTotal: parseFloat(mostRecent[6]),
            ytdPercentageChange: parseFloat(mostRecent[8]),
            monthlyData: data.map(row => ({
                date: new Date(row[0]),
                value: parseFloat(row[1])
            }))
        };
    } catch (error) {
        console.error('Error loading Accomodation Employment data:', error);
        return null;
    }
}


// Function to load Consumer Confidence
async function loadConsumerConfidence() {
    try {
        const response = await fetch('./data/vw_kpi_cboc_consumer_confidence.csv?' + Math.random());
        const csvText = await response.text();
        const rows = csvText.split('\n').map(row => row.replace(/"/g, '')).map(row => row.split(','));
        const data = rows.slice(1).filter(row => row.length > 1);

        // Get the most recent row
        const mostRecent = data[data.length - 1];
        const date = new Date(mostRecent[0]);

        return {
            monthYear: date.toLocaleString('default', { month: 'long', year: 'numeric', timeZone: 'UTC' }),
            ytdTotal: parseFloat(mostRecent[6]),
            ytdPercentageChange: parseFloat(mostRecent[8]),
            monthlyData: data.map(row => ({
                date: new Date(row[0]),
                value: parseFloat(row[1])
            }))
        };
    } catch (error) {
        console.error('Error loading Tourism Business Counts data:', error);
        return null;
    }
}

async function loadRestaurantSales() {
    try {
        const response = await fetch('./data/vw_kpi_economic_restaurant_spending.csv?' + Math.random());
        const csvText = await response.text();
        const rows = csvText.split('\n').map(row => row.replace(/"/g, '')).map(row => row.split(','));
        const data = rows.slice(1).filter(row => row.length > 1);

        // Get the most recent row
        const mostRecent = data[data.length - 1];
        const date = new Date(mostRecent[0]);

        return {
            monthYear: date.toLocaleString('default', { month: 'long', year: 'numeric', timeZone: 'UTC' }),
            ytdTotal: '$' + (parseFloat(mostRecent[6]) / 1000000).toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + 'M CAD',
            ytdPercentageChange: parseFloat(mostRecent[8]),
            monthlyData: data.map(row => ({
                date: new Date(row[0]),
                value: parseFloat(row[1])
            }))
        };
    } catch (error) {
        console.error('Error loading Restaurant sales data:', error);
        return null;
    }
}


// Function to create arrow SVG
export function createArrowSvg(changeValue) {
    if (changeValue == 0) {
        return `<svg class="svg-equals" width="20" height="20" viewBox="0 0 448 512">
            <path fill="currentColor" d="M48 224h352c8.8 0 16 7.2 16 16v32c0 8.8 7.2 16-16 16H48c-8.8 0-16-7.2-16-16v-32c0-8.8 7.2-16 16-16zm0 128h352c8.8 0 16 7.2 16 16v32c0 8.8 7.2 16-16 16H48c-8.8 0-16-7.2-16-16v-32c0-8.8 7.2-16 16-16z"></path>
        </svg>`;
    }

    return `<svg class="svg-arrow" width="20" height="20" viewBox="0 0 448 512" style="transform: ${changeValue > 0 ? 'none' : 'rotate(180deg)'}">
        <path fill="currentColor" d="M34.9 289.5l-22.2-22.2c-9.4-9.4-9.4-24.6 0-33.9L207 39c9.4-9.4 24.6-9.4 33.9 0l194.3 194.3c9.4 9.4 9.4 24.6 0 33.9L413 289.4c-9.5-9.5-25 9.3-34.3-.4L264 168.6V456c0 13.3-10.7 24-24 24h-32c-13.3 0-24-10.7-24-24V168.6L69.2 289.1c-9.3-9.8-24.8-10-34.3.4z"></path>
    </svg>`;
}

// Function to format spending in millions
function formatSpendingInMillions(value) {
    return `$${(value / 1000000).toFixed(1)}M`;
}

// Function to format numbers in thousands
function formatInThousands(value) {
    return `${(Math.round((value / 1000)) * 1000).toLocaleString()}`;
}

// Function to format percentage
function formatPercentage(value) {
    const sign = value < 0 ? '-' : '';
    return `${sign}${Math.abs(value).toFixed(1)}%`;
}

// Function to format currency
function formatCurrency(value) {
    return `$${value.toFixed(2)} CAD`;
}

// Function to update KPI content
function updateKPIContent(containerId, data, title) {
    const container = document.getElementById(containerId);
    let formattedTotal = data.ytdTotal.toLocaleString();
    let subheading = '';
    let isAdditionalIndicator = containerId.startsWith('additional');

    // Special formatting for different indicators
    if (title === 'Economic overview') {
        formattedTotal = (data.ytdLow !== null && data.ytdHigh !== null)
            ? `$${Math.round(data.ytdLow)}M – $${Math.round(data.ytdHigh)}M`
            : formatSpendingInMillions(data.ytdTotal);
        subheading = 'Estimated gross business revenue attributable to tourism, GDP, and more';
    } else if (title === 'Airport arrivals') {
        formattedTotal = formatInThousands(data.ytdTotal);
        subheading = 'Erik Nielsen Whitehorse International Airport';
    } else if (title === 'Visitor spending') {
        subheading = 'Credit card spending at payment terminals';
    } else if (title === 'Border crossings') {
        formattedTotal = formatInThousands(data.ytdTotal);
        subheading = 'Travelers entering through Canadian customs';
    } else if (title === 'Tourism industry performance index') {
        formattedTotal = data.ytdTotal.toFixed(1);
        subheading = 'Composite measure of tourism-related economic activity';
    } else if (title === 'Estimated visitors') {
        subheading = 'Total visitors to the Yukon';
    } else if (title === 'Resident perceptions') {
        formattedTotal = `${data.ytdTotal}%`;
        subheading = `Yukoners who agree tourism is good for the Yukon overall.`;
    } else if (title === 'Hotel occupancy rate') {
        formattedTotal = formatPercentage(data.ytdTotal);
        subheading = 'Average room occupancy rate';
    } else if (title === 'Average daily room rate') {
        formattedTotal = formatCurrency(data.ytdTotal);
        subheading = 'Average daily room rate';
    } else if (title === 'Average revenue per room') {
        formattedTotal = formatCurrency(data.ytdTotal);
        subheading = 'Average revenue per available room';
    } else if (title === 'Rental occupancy rate') {
        formattedTotal = formatPercentage(data.ytdTotal);
        subheading = 'Average STR occupancy rate';
    } else if (title === 'STR average daily rate') {
        formattedTotal = formatCurrency(data.ytdTotal);
        subheading = 'Average STR daily rate';
    } else if (title === 'Revenue per room') {
        formattedTotal = formatCurrency(data.ytdTotal);
        subheading = 'Average STR revenue per room';
    } else if (title === 'Tourism businesses') {
        formattedTotal = formatInThousands(data.ytdTotal);
        subheading = 'Business counts';
    }

    if (isAdditionalIndicator) {
        // Small Indicator cards
        container.innerHTML = `
            <div class="ytd-change ${data.ytdPercentageChange >= 1 ? 'positive' :
                data.ytdPercentageChange <= -1 ? 'negative' : 'neutral'
            }">
                ${createArrowSvg(data.ytdPercentageChange)}
            </div>
            <div class="dataset-name">${title}</div>
            <div class="ytd-total">${formattedTotal}</div>
            <div class="percentage-change ${data.ytdPercentageChange >= 1 ? 'positive' :
                data.ytdPercentageChange <= -1 ? 'negative' : 'neutral'
            }">
                ${data.ytdPercentageChange < 0 ? '-' : ''}${Math.abs(data.ytdPercentageChange).toFixed(1)}% y/y
            </div>
            <div class="current-month">${data.monthYear}</div>
        `;
    } else {
        // Main Indicators
        container.innerHTML = `
            <div class="current-month">${data.monthYear}</div>
            <div class="dataset-name">${title}</div>
            <div class="dataset-subheading">${subheading}</div>
            <div class="ytd-total">${formattedTotal}</div>
            <div class="ytd-change ${data.ytdPercentageChange >= 1 ? 'positive' :
                data.ytdPercentageChange <= -1 ? 'negative' : 'neutral'
            }" ${title === 'Economic overview' ? 'style="display:none"' : ''}>
                ${createArrowSvg(data.ytdPercentageChange)}
                ${data.changeLabel || `${data.ytdPercentageChange < 0 ? '-' : ''}${Math.abs(data.ytdPercentageChange).toFixed(1)}% y/y`}
            </div>
        `;
    }
}

// Function to create a KPI chart
function createKPIChart(containerId, data, ytdPercentageChange) {
    let color;
    if (ytdPercentageChange > -1 && ytdPercentageChange < 1) {
        color = '#6c757d';  // Dark grey for neutral changes
    } else if (ytdPercentageChange >= 1) {
        color = '#0f6723';  // Green for positive changes
    } else {
        color = '#a42330';  // Red for negative changes
    }

    const currentDate = new Date();
    const tenYearsAgo = new Date();
    tenYearsAgo.setFullYear(currentDate.getFullYear() - 10);

    const tenYearData = data
        .filter(item => item.date >= tenYearsAgo)
        .sort((a, b) => a.date - b.date)  // Sort by date ascending
        .map(item => [item.date.getTime(), item.value]);

    Highcharts.chart(containerId, {
        chart: {
            type: 'area',
            height: 100,
            margin: [0, 0, 0, 0],
            backgroundColor: 'transparent',
            style: {
                overflow: 'visible'
            }
        },
        title: null,
        credits: { enabled: false },
        xAxis: { visible: false },
        yAxis: { visible: false, min: 0 },
        legend: { enabled: false },
        tooltip: { enabled: false },
        plotOptions: {
            area: {
                marker: { enabled: false },
                lineWidth: 2,
                states: { hover: { enabled: false } },
                fillColor: {
                    linearGradient: {
                        x1: 0,
                        y1: 0,
                        x2: 0,
                        y2: 1
                    },
                    stops: [
                        [0, Highcharts.color(color).setOpacity(0.3).get()],
                        [1, Highcharts.color(color).setOpacity(0).get()]
                    ]
                },
                color: color
            }
        },
        series: [{
            data: tenYearData,
            showInLegend: false
        }]
    });
}

function createYearlyKPIChart(containerId, data, ytdPercentageChange, yMin = 0) {
    let color;
    if (ytdPercentageChange > -1 && ytdPercentageChange < 1) {
        color = '#6c757d';
    } else if (ytdPercentageChange >= 1) {
        color = '#0f6723';
    } else {
        color = '#a42330';
    }

    const currentYear = new Date().getFullYear();
    const tenYearsAgo = currentYear - 10;

    const yearlyData = data
        .filter(item => item.year >= tenYearsAgo)
        .sort((a, b) => a.year - b.year)
        .map(item => [new Date(item.year, 0, 1).getTime(), item.value]);

    Highcharts.chart(containerId, {
        chart: {
            type: 'area',
            height: 100,
            margin: [0, 0, 0, 0],
            backgroundColor: 'transparent',
            style: { overflow: 'visible' }
        },
        title: null,
        credits: { enabled: false },
        xAxis: { visible: false },
        yAxis: { visible: false, min: yMin, startOnTick: false },
        legend: { enabled: false },
        tooltip: { enabled: false },
        plotOptions: {
            area: {
                threshold: yMin,
                marker: { enabled: false },
                lineWidth: 2,
                states: { hover: { enabled: false } },
                fillColor: {
                    linearGradient: { x1: 0, y1: 0, x2: 0, y2: 1 },
                    stops: [
                        [0, Highcharts.color(color).setOpacity(0.3).get()],
                        [1, Highcharts.color(color).setOpacity(0).get()]
                    ]
                },
                color: color
            }
        },
        series: [{ data: yearlyData, showInLegend: false }]
    });
}


function createEconomicOverviewChart(containerId, mediumData, highData, lowData) {
    const color = '#6c757d';
    const currentYear = new Date().getFullYear();
    const tenYearsAgo = currentYear - 10;

    function toChartData(arr) {
        return arr
            .filter(item => item.year >= tenYearsAgo)
            .sort((a, b) => a.year - b.year)
            .map(item => [new Date(item.year, 0, 1).getTime(), item.value]);
    }

    // One continuous upper boundary: medium values up to 2022, high values after
    const upperData = [
        ...mediumData,
        ...highData.filter(d => d.year > 2022)
    ];

    Highcharts.chart(containerId, {
        chart: {
            type: 'line',
            height: 100,
            margin: [0, 0, 0, 0],
            backgroundColor: 'transparent',
            style: { overflow: 'visible' }
        },
        title: null,
        credits: { enabled: false },
        xAxis: { visible: false },
        yAxis: { visible: false, min: 0 },
        legend: { enabled: false },
        tooltip: { enabled: false },
        plotOptions: {
            series: {
                marker: { enabled: false },
                lineWidth: 2,
                enableMouseTracking: false,
                color: color
            }
        },
        series: [
            { data: toChartData(lowData), showInLegend: false, color: color, zIndex: 1 },
            {
                type: 'area',
                data: toChartData(upperData),
                showInLegend: false,
                color: color,
                zIndex: 2,
                fillColor: {
                    linearGradient: { x1: 0, y1: 0, x2: 0, y2: 1 },
                    stops: [
                        [0, Highcharts.color(color).setOpacity(0.3).get()],
                        [1, Highcharts.color(color).setOpacity(0).get()]
                    ]
                }
            }
        ]
    });
}

// Initialize everything when the document is ready
document.addEventListener('DOMContentLoaded', async function () {
    const [
        tipiData,
        visitorsData,
        airportData,
        intlData,
        spendingData,
        vspendData,
        occupancyData,
        roomRateData,
        revenuePerRoomData,
        strOccupancyData,
        strADRData,
        strRevPARData,
        scAccommodationEmployment,
        scRestaurantSales,
        consumerConfidence,
        residentPerceptionsData
    ] = await Promise.all([
        loadTIPIData(),
        loadEstimatedVisitorsData(),
        loadAirportData(),
        loadIntlTravelersData(),
        loadSpendingData(),
        loadVisitorSpendingData(),
        loadOccupancyData(),
        loadRoomRateData(),
        loadRevenuePerRoomData(),
        loadSTROccupancyData(),
        loadSTRADRData(),
        loadSTRRevPARData(),
        loadAccommodationEmployment(),
        loadRestaurantSales(),
        loadConsumerConfidence(),
        loadResidentPerceptionsData()
    ]);

    if (tipiData) {
        updateKPIContent('indicator1-content', tipiData, 'Tourism industry performance index');
        createYearlyKPIChart('indicator1-chart', tipiData.yearlyData, tipiData.ytdPercentageChange);
    }
    if (visitorsData) {
        updateKPIContent('indicator2-content', visitorsData, 'Estimated visitors');
        createYearlyKPIChart('indicator2-chart', visitorsData.yearlyData, visitorsData.ytdPercentageChange);
    }
    if (airportData) {
        updateKPIContent('indicator3-content', airportData, 'Airport arrivals');
        createKPIChart('indicator3-chart', airportData.monthlyData, airportData.ytdPercentageChange);
    }
    if (intlData) {
        updateKPIContent('indicator4-content', intlData, 'Border crossings');
        createKPIChart('indicator4-chart', intlData.monthlyData, intlData.ytdPercentageChange);
    }
    /*if (spendingData) {
        updateKPIContent('indicator5-content', spendingData, 'Economic overview');
        createEconomicOverviewChart('indicator5-chart', spendingData.mediumData, spendingData.highData, spendingData.lowData);
    }*/
    if (vspendData) {
        updateKPIContent('indicator6-content', vspendData, 'Visitor spending');
        createKPIChart('indicator6-chart', vspendData.monthlyData, vspendData.ytdPercentageChange);
    }
    if (residentPerceptionsData) {
        updateKPIContent('indicator7-content', residentPerceptionsData, 'Resident perceptions');
        createYearlyKPIChart('indicator7-chart', residentPerceptionsData.yearlyData,
            residentPerceptionsData.ytdPercentageChange, 60); // y-axis starts at 60% so the 91–94% range isn't flat
    }

    if (occupancyData) updateKPIContent('additional1-content', occupancyData, 'Hotel occupancy rate');
    if (roomRateData) updateKPIContent('additional2-content', roomRateData, 'Avg. daily rate');
    if (revenuePerRoomData) updateKPIContent('additional3-content', revenuePerRoomData, 'RevPAR');
    if (strOccupancyData) updateKPIContent('additional6-content', strOccupancyData, 'Rental occupancy rate');
    if (strADRData) updateKPIContent('additional7-content', strADRData, 'Avg. daily rate');
    if (strRevPARData) updateKPIContent('additional8-content', strRevPARData, 'RevPAR');
    if (scAccommodationEmployment) updateKPIContent('additional12-content', scAccommodationEmployment, 'Employment in accom.');
    if (scRestaurantSales) updateKPIContent('additional13-content', scRestaurantSales, 'YTD restaurant sales');
    if (consumerConfidence) updateKPIContent('additional16-content', consumerConfidence, 'Consumer confidence');
});

