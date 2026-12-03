// Resident perceptions of tourism: one chart per impact area tab.
// Data: one row per survey year x statement, whole-number percentages.
// Columns: survey_year, category, indicator, measure, pct

document.addEventListener('DOMContentLoaded', function () {
    // Sequential palette for survey years (oldest = lightest)
    const YEAR_COLORS = ['#97c1cd', '#0097A9', '#244C5A', '#512A44', '#7A9A01'];

    const TABS = [
        { category: 'Overall', container: 'rp-overall-chart', title: 'Overall perceptions of tourism' },
        { category: 'Economic', container: 'rp-economic-chart', title: 'Economic impacts of tourism' },
        { category: 'Social and cultural', container: 'rp-social-chart', title: 'Social and cultural impacts of tourism' },
        { category: 'Environmental', container: 'rp-environmental-chart', title: 'Environmental impacts of tourism' },
        { category: 'Community', container: 'rp-community-chart', title: 'Community impacts of tourism' }
    ];

    fetch('./data/tc_resident_perceptions_of_tourism.csv?' + Math.random())
        .then(response => response.text())
        .then(csvText => {
            const rows = csvText
                .split(/\r?\n/)
                .filter(r => r.trim())
                .slice(1)
                .map(r => r.replace(/"/g, '').split(','))
                .filter(r => r.length >= 5)
                .map(r => ({
                    year: parseInt(r[0]),
                    category: r[1].trim(),
                    indicator: r[2].trim(),
                    pct: parseInt(r[4])
                }))
                .filter(r => !isNaN(r.year) && !isNaN(r.pct));

            const years = [...new Set(rows.map(r => r.year))].sort((a, b) => a - b);

            const charts = TABS.map(tab => {
                const tabRows = rows.filter(r => r.category === tab.category);
                // Statements in CSV order
                const statements = [...new Set(tabRows.map(r => r.indicator))];
                const valueFor = (statement, year) => {
                    const row = tabRows.find(r => r.indicator === statement && r.year === year);
                    return row ? row.pct : null;
                };

                return Highcharts.chart(tab.container, {
                    credits: { enabled: false },
                    chart: { type: 'column' },
                    title: { text: tab.title },
                    subtitle: { text: 'Percentage of Yukoners who agree or strongly agree' },
                    xAxis: {
                        categories: statements,
                        labels: { style: { width: '220px', textOverflow: 'none' } }
                    },
                    yAxis: {
                        title: { text: 'Percent' },
                        min: 0,
                        max: 100,
                        labels: { format: '{value}%' }
                    },
                    tooltip: { shared: true, valueSuffix: '%' },
                    plotOptions: {
                        column: {
                            groupPadding: 0.15,
                            pointPadding: 0.05,
                            dataLabels: {
                                enabled: true,
                                format: '{y}%',
                                // Keep labels above bars that are close to 100%
                                crop: false,
                                overflow: 'allow',
                                inside: false,
                                style: { fontSize: '11px', fontWeight: 'bold', textOutline: 'none' }
                            }
                        }
                    },
                    series: years.map((year, i) => ({
                        name: year.toString(),
                        color: YEAR_COLORS[i % YEAR_COLORS.length],
                        data: statements.map(s => valueFor(s, year))
                    }))
                });
            });

            // Charts in hidden tabs render at the wrong width; reflow when a tab is shown
            $('#data-tabs a[data-toggle="tab"]').on('shown.bs.tab', function () {
                charts.forEach(chart => chart.reflow());
            });
        })
        .catch(error => {
            console.error('Error loading Resident Perceptions data:', error);
        });
});
