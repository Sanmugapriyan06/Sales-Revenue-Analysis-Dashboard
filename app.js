// Wait for DOM content to be fully loaded
document.addEventListener('DOMContentLoaded', () => {
    // 1. Initial State Management
    let salesData = typeof rawSalesData !== 'undefined' ? rawSalesData : [];
    
    // Active filters state
    const filters = {
        startDate: '',
        endDate: '',
        categories: new Set(),
        regions: new Set(),
        state: '',
        rep: '',
        payments: new Set()
    };

    // Table State
    const tableState = {
        currentPage: 1,
        pageSize: 10,
        sortBy: 'Order Date',
        sortDesc: true,
        searchQuery: ''
    };

    // Global references to ApexCharts instances
    let trendChart, categorySalesChart, categoryProfitChart, topProductsChart, salesRepChart, paymentModeChart;

    // Helper functions for formatting
    const formatCurrency = (val) => {
        if (Math.abs(val) >= 1e6) {
            return '$' + (val / 1e6).toFixed(2) + 'M';
        } else if (Math.abs(val) >= 1e3) {
            return '$' + (val / 1e3).toFixed(1) + 'K';
        }
        return '$' + val.toFixed(2);
    };

    const formatPercent = (val) => {
        return val.toFixed(1) + '%';
    };

    const formatNumber = (val) => {
        return val.toLocaleString();
    };

    // 2. Initialize Slicers & Filters
    function initFilters() {
        if (salesData.length === 0) return;

        // Get unique values from dataset
        const categories = [...new Set(salesData.map(d => d['Product Category']))].sort();
        const regions = [...new Set(salesData.map(d => d['Region']))].sort();
        const states = [...new Set(salesData.map(d => d['State']))].sort();
        const reps = [...new Set(salesData.map(d => d['Sales Representative']))].sort();
        const payments = [...new Set(salesData.map(d => d['Payment Mode']))].sort();
        
        // Find min/max dates
        const dates = salesData.map(d => new Date(d['Order Date']));
        const minDate = new Date(Math.min(...dates));
        const maxDate = new Date(Math.max(...dates));

        // Format dates to YYYY-MM-DD
        const formatDateString = (date) => date.toISOString().split('T')[0];
        
        // Set date inputs
        const startDateInput = document.getElementById('start-date');
        const endDateInput = document.getElementById('end-date');
        
        startDateInput.min = formatDateString(minDate);
        startDateInput.max = formatDateString(maxDate);
        startDateInput.value = formatDateString(minDate);
        
        endDateInput.min = formatDateString(minDate);
        endDateInput.max = formatDateString(maxDate);
        endDateInput.value = formatDateString(maxDate);

        filters.startDate = startDateInput.value;
        filters.endDate = endDateInput.value;

        // Date Slider logic: map 0-100 to start date range
        const dateSlider = document.getElementById('date-slider');
        dateSlider.addEventListener('input', (e) => {
            const percentage = e.target.value / 100;
            const diffTime = maxDate - minDate;
            const targetTime = minDate.getTime() + (diffTime * percentage);
            const targetDate = new Date(targetTime);
            
            startDateInput.value = formatDateString(targetDate);
            filters.startDate = startDateInput.value;
            onFilterChange();
        });

        // Date input event listeners
        startDateInput.addEventListener('change', (e) => {
            filters.startDate = e.target.value;
            // Update slider position
            const currentVal = new Date(e.target.value).getTime();
            const percent = ((currentVal - minDate.getTime()) / (maxDate.getTime() - minDate.getTime())) * 100;
            dateSlider.value = percent || 0;
            onFilterChange();
        });

        endDateInput.addEventListener('change', (e) => {
            filters.endDate = e.target.value;
            onFilterChange();
        });

        // Render Product Category checkboxes
        const categoryContainer = document.getElementById('category-slicer');
        categoryContainer.innerHTML = '';
        categories.forEach(cat => {
            const label = document.createElement('label');
            label.className = 'slicer-checkbox-label';
            label.innerHTML = `
                <input type="checkbox" value="${cat}" data-type="categories">
                <span>${cat}</span>
            `;
            categoryContainer.appendChild(label);
        });

        // Render Region checkboxes
        const regionContainer = document.getElementById('region-slicer');
        regionContainer.innerHTML = '';
        regions.forEach(reg => {
            const label = document.createElement('label');
            label.className = 'slicer-checkbox-label';
            label.innerHTML = `
                <input type="checkbox" value="${reg}" data-type="regions">
                <span>${reg}</span>
            `;
            regionContainer.appendChild(label);
        });

        // Populate State dropdown
        const stateSelect = document.getElementById('state-select');
        stateSelect.innerHTML = '<option value="">All States</option>';
        states.forEach(state => {
            const opt = document.createElement('option');
            opt.value = state;
            opt.textContent = state;
            stateSelect.appendChild(opt);
        });
        stateSelect.addEventListener('change', (e) => {
            filters.state = e.target.value;
            onFilterChange();
        });

        // Populate Sales Representative dropdown
        const repSelect = document.getElementById('rep-select');
        repSelect.innerHTML = '<option value="">All Representatives</option>';
        reps.forEach(rep => {
            const opt = document.createElement('option');
            opt.value = rep;
            opt.textContent = rep;
            repSelect.appendChild(opt);
        });
        repSelect.addEventListener('change', (e) => {
            filters.rep = e.target.value;
            onFilterChange();
        });

        // Render Payment Mode checkboxes
        const paymentContainer = document.getElementById('payment-slicer');
        paymentContainer.innerHTML = '';
        payments.forEach(pay => {
            const label = document.createElement('label');
            label.className = 'slicer-checkbox-label';
            label.innerHTML = `
                <input type="checkbox" value="${pay}" data-type="payments">
                <span>${pay}</span>
            `;
            paymentContainer.appendChild(label);
        });

        // Dynamic checkboxes event handler
        document.querySelectorAll('.slicer-body input[type="checkbox"]').forEach(box => {
            box.addEventListener('change', (e) => {
                const value = e.target.value;
                const filterType = e.target.getAttribute('data-type');
                
                if (e.target.checked) {
                    filters[filterType].add(value);
                } else {
                    filters[filterType].delete(value);
                }

                // If map region is clicked, we sync checkbox and vice versa
                if (filterType === 'regions') {
                    updateMapRegionSelectionVisuals();
                }

                onFilterChange();
            });
        });

        // Setup Reset Button
        document.getElementById('reset-filters').addEventListener('click', () => {
            // Reset input values
            startDateInput.value = formatDateString(minDate);
            endDateInput.value = formatDateString(maxDate);
            dateSlider.value = 0;
            stateSelect.value = '';
            repSelect.value = '';
            
            // Clear checked state
            document.querySelectorAll('.slicer-body input[type="checkbox"]').forEach(box => {
                box.checked = false;
            });

            // Clear sets
            filters.startDate = startDateInput.value;
            filters.endDate = endDateInput.value;
            filters.categories.clear();
            filters.regions.clear();
            filters.state = '';
            filters.rep = '';
            filters.payments.clear();

            // Clear map selection
            document.querySelectorAll('.map-region-path').forEach(p => p.classList.remove('selected', 'active'));
            document.querySelectorAll('.legend-pill').forEach(p => p.classList.remove('active'));

            onFilterChange();
        });

        // Update local time display in sidebar footer
        const now = new Date();
        document.getElementById('time-display').textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }

    // 3. Filter Dataset Logic
    function getFilteredData() {
        return salesData.filter(d => {
            // Date bounds
            if (filters.startDate && d['Order Date'] < filters.startDate) return false;
            if (filters.endDate && d['Order Date'] > filters.endDate) return false;
            
            // Categories multiselect
            if (filters.categories.size > 0 && !filters.categories.has(d['Product Category'])) return false;
            
            // Regions multiselect
            if (filters.regions.size > 0 && !filters.regions.has(d['Region'])) return false;
            
            // State select
            if (filters.state && d['State'] !== filters.state) return false;
            
            // Representative select
            if (filters.rep && d['Sales Representative'] !== filters.rep) return false;
            
            // Payment modes multiselect
            if (filters.payments.size > 0 && !filters.payments.has(d['Payment Mode'])) return false;
            
            return true;
        });
    }

    // Handle updates when filters change
    function onFilterChange() {
        const filtered = getFilteredData();
        
        // Calculate & Update Metrics
        updateKPIs(filtered);
        
        // Update Charts
        updateCharts(filtered);
        
        // Update Map Heatmap
        updateMapColors(filtered);
        
        // Update Insights
        updateInsights(filtered);

        // Reset Table Page to 1 on filter change
        tableState.currentPage = 1;
        updateTable(filtered);
    }

    // 4. Calculate KPI Cards
    function updateKPIs(filteredData) {
        const total = filteredData.length;
        if (total === 0) {
            document.getElementById('val-sales').textContent = '$0.00';
            document.getElementById('val-revenue').textContent = '$0.00';
            document.getElementById('val-profit').textContent = '$0.00';
            document.getElementById('val-orders').textContent = '0';
            document.getElementById('val-aov').textContent = '$0.00';
            document.getElementById('val-margin').textContent = '0.0%';
            
            // Set trend states to neutral
            updateKPITrend('sales', 0, true);
            updateKPITrend('revenue', 0, true);
            updateKPITrend('profit', 0, true);
            updateKPITrend('orders', 0, true);
            updateKPITrend('aov', 0, true);
            updateKPITrend('margin', 0, true);
            return;
        }

        // Calculate current KPIs
        const totalSales = filteredData.reduce((acc, curr) => acc + curr['Total Sales'], 0);
        const totalRevenue = filteredData.reduce((acc, curr) => acc + curr['Revenue'], 0);
        const totalProfit = filteredData.reduce((acc, curr) => acc + curr['Profit'], 0);
        const totalOrders = new Set(filteredData.map(d => d['Order ID'])).size;
        const avgOrderValue = totalOrders > 0 ? totalSales / totalOrders : 0;
        const profitMargin = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;

        // Render Values
        document.getElementById('val-sales').textContent = formatCurrency(totalSales);
        document.getElementById('val-revenue').textContent = formatCurrency(totalRevenue);
        document.getElementById('val-profit').textContent = formatCurrency(totalProfit);
        document.getElementById('val-orders').textContent = formatNumber(totalOrders);
        document.getElementById('val-aov').textContent = formatCurrency(avgOrderValue);
        document.getElementById('val-margin').textContent = formatPercent(profitMargin);

        // Chronological Trend Calculation:
        // Split filteredData in two chronological halves and compute rates
        const datesSorted = [...filteredData].sort((a, b) => a['Order Date'].localeCompare(b['Order Date']));
        const halfCount = Math.floor(datesSorted.length / 2);
        
        if (halfCount > 0) {
            const firstHalf = datesSorted.slice(0, halfCount);
            const secondHalf = datesSorted.slice(halfCount);

            // Compute metrics for both halves
            const getMetrics = (dataSegment) => {
                const sales = dataSegment.reduce((acc, curr) => acc + curr['Total Sales'], 0);
                const rev = dataSegment.reduce((acc, curr) => acc + curr['Revenue'], 0);
                const prof = dataSegment.reduce((acc, curr) => acc + curr['Profit'], 0);
                const ord = new Set(dataSegment.map(d => d['Order ID'])).size;
                return {
                    sales,
                    rev,
                    prof,
                    ord,
                    aov: ord > 0 ? sales / ord : 0,
                    margin: rev > 0 ? (prof / rev) * 100 : 0
                };
            };

            const h1 = getMetrics(firstHalf);
            const h2 = getMetrics(secondHalf);

            // Calc percentage changes
            const calcPct = (prev, curr) => prev > 0 ? ((curr - prev) / prev) * 100 : 0;

            updateKPITrend('sales', calcPct(h1.sales, h2.sales));
            updateKPITrend('revenue', calcPct(h1.rev, h2.rev));
            updateKPITrend('profit', calcPct(h1.prof, h2.prof));
            updateKPITrend('orders', calcPct(h1.ord, h2.ord));
            updateKPITrend('aov', calcPct(h1.aov, h2.aov));
            // Profit margin percentage difference is simply point basis change or rate of change
            updateKPITrend('margin', h2.margin - h1.margin, false, true);
        } else {
            updateKPITrend('sales', 0, true);
            updateKPITrend('revenue', 0, true);
            updateKPITrend('profit', 0, true);
            updateKPITrend('orders', 0, true);
            updateKPITrend('aov', 0, true);
            updateKPITrend('margin', 0, true);
        }
    }

    // Helper to update KPI card trend indicator
    function updateKPITrend(metricId, changeVal, reset = false, isMargin = false) {
        const trendEl = document.getElementById(`trend-${metricId}`);
        if (reset) {
            trendEl.className = 'kpi-trend neutral';
            trendEl.innerHTML = `<i data-lucide="minus"></i> 0.0% vs prev`;
            lucide.createIcons();
            return;
        }

        const isPositive = changeVal >= 0;
        const absVal = Math.abs(changeVal).toFixed(1);
        const sign = isPositive ? '+' : '-';
        const labelSuffix = isMargin ? 'pp vs prev' : '% vs prev';

        if (isPositive) {
            trendEl.className = 'kpi-trend positive';
            trendEl.innerHTML = `<i data-lucide="trending-up"></i> ${sign}${absVal}${labelSuffix}`;
        } else {
            trendEl.className = 'kpi-trend negative';
            trendEl.innerHTML = `<i data-lucide="trending-down"></i> ${sign}${absVal}${labelSuffix}`;
        }
        
        // Re-render lucide icon dynamically
        lucide.createIcons();
    }

    // 5. Initialize Charts (ApexCharts Config)
    function initCharts() {
        // Shared ApexCharts defaults
        const commonOptions = {
            chart: {
                fontFamily: 'Inter, sans-serif',
                toolbar: { show: false },
                background: 'transparent'
            },
            colors: ['#2563eb', '#10b981', '#8b5cf6', '#f97316', '#6366f1', '#f43f5e'],
            grid: {
                borderColor: '#f1f5f9',
                strokeDashArray: 4
            },
            stroke: {
                curve: 'smooth',
                width: 2
            },
            legend: {
                position: 'top',
                horizontalAlign: 'right'
            }
        };

        // A. Monthly Performance Trend Chart (Line / Area Combined)
        const trendOptions = {
            ...commonOptions,
            chart: {
                ...commonOptions.chart,
                type: 'line',
                height: 320
            },
            stroke: {
                width: [3, 2],
                curve: 'smooth'
            },
            fill: {
                type: ['solid', 'gradient'],
                gradient: {
                    shadeIntensity: 1,
                    opacityFrom: 0.35,
                    opacityTo: 0.05,
                    stops: [0, 90, 100]
                }
            },
            series: [],
            xaxis: {
                type: 'category',
                labels: {
                    style: { colors: '#64748b', fontSize: '11px' }
                }
            },
            yaxis: [
                {
                    title: { text: 'Sales', style: { color: '#2563eb', fontWeight: 600 } },
                    labels: {
                        formatter: val => formatCurrency(val),
                        style: { colors: '#2563eb' }
                    }
                },
                {
                    opposite: true,
                    title: { text: 'Revenue', style: { color: '#10b981', fontWeight: 600 } },
                    labels: {
                        formatter: val => formatCurrency(val),
                        style: { colors: '#10b981' }
                    }
                }
            ],
            tooltip: {
                shared: true,
                intersect: false,
                y: {
                    formatter: val => formatCurrency(val)
                }
            }
        };
        trendChart = new ApexCharts(document.getElementById('monthly-trend-chart'), trendOptions);
        trendChart.render();

        // B. Sales by Product Category (Horizontal Bar Chart)
        const categorySalesOptions = {
            ...commonOptions,
            chart: {
                type: 'bar',
                height: 250,
                toolbar: { show: false }
            },
            plotOptions: {
                bar: {
                    horizontal: true,
                    borderRadius: 4,
                    barHeight: '60%'
                }
            },
            colors: ['#2563eb'],
            series: [{ name: 'Total Sales', data: [] }],
            xaxis: {
                categories: [],
                labels: {
                    formatter: val => formatCurrency(val),
                    style: { colors: '#64748b', fontSize: '10px' }
                }
            },
            yaxis: {
                labels: {
                    style: { colors: '#0f172a', fontWeight: 500 }
                }
            },
            tooltip: {
                y: { formatter: val => formatCurrency(val) }
            }
        };
        categorySalesChart = new ApexCharts(document.getElementById('sales-category-chart'), categorySalesOptions);
        categorySalesChart.render();

        // C. Profit by Category (Vertical Column Chart)
        const categoryProfitOptions = {
            ...commonOptions,
            chart: {
                type: 'bar',
                height: 250,
                toolbar: { show: false }
            },
            plotOptions: {
                bar: {
                    horizontal: false,
                    columnWidth: '50%',
                    borderRadius: 4,
                    dataLabels: { position: 'top' }
                }
            },
            colors: ['#8b5cf6'],
            series: [{ name: 'Profit', data: [] }],
            xaxis: {
                categories: [],
                labels: {
                    style: { colors: '#64748b', fontSize: '11px' }
                }
            },
            yaxis: {
                labels: {
                    formatter: val => formatCurrency(val),
                    style: { colors: '#64748b' }
                }
            },
            dataLabels: {
                enabled: true,
                formatter: val => formatCurrency(val),
                offsetY: -20,
                style: {
                    fontSize: '10px',
                    colors: ["#304758"]
                }
            },
            tooltip: {
                y: { formatter: val => formatCurrency(val) }
            }
        };
        categoryProfitChart = new ApexCharts(document.getElementById('profit-category-chart'), categoryProfitOptions);
        categoryProfitChart.render();

        // D. Top 10 Products by Revenue (Horizontal Bar Chart)
        const topProductsOptions = {
            ...commonOptions,
            chart: {
                type: 'bar',
                height: 300,
                toolbar: { show: false }
            },
            plotOptions: {
                bar: {
                    horizontal: true,
                    borderRadius: 6,
                    barHeight: '70%'
                }
            },
            colors: ['#10b981'],
            series: [{ name: 'Revenue', data: [] }],
            xaxis: {
                categories: [],
                labels: {
                    formatter: val => formatCurrency(val),
                    style: { colors: '#64748b' }
                }
            },
            yaxis: {
                labels: {
                    maxWidth: 160,
                    style: { colors: '#0f172a', fontWeight: 500 }
                }
            },
            tooltip: {
                y: { formatter: val => formatCurrency(val) }
            }
        };
        topProductsChart = new ApexCharts(document.getElementById('top-products-chart'), topProductsOptions);
        topProductsChart.render();

        // E. Revenue by Sales Representative (Vertical Column Chart)
        const salesRepOptions = {
            ...commonOptions,
            chart: {
                type: 'bar',
                height: 300,
                toolbar: { show: false }
            },
            plotOptions: {
                bar: {
                    horizontal: false,
                    columnWidth: '55%',
                    borderRadius: 6
                }
            },
            colors: ['#f97316'],
            series: [{ name: 'Revenue', data: [] }],
            xaxis: {
                categories: [],
                labels: {
                    style: { colors: '#64748b' }
                }
            },
            yaxis: {
                labels: {
                    formatter: val => formatCurrency(val),
                    style: { colors: '#64748b' }
                }
            },
            tooltip: {
                y: { formatter: val => formatCurrency(val) }
            }
        };
        salesRepChart = new ApexCharts(document.getElementById('sales-rep-chart'), salesRepOptions);
        salesRepChart.render();

        // F. Payment Mode Distribution (Donut Chart)
        const paymentModeOptions = {
            ...commonOptions,
            chart: {
                type: 'donut',
                height: 300
            },
            stroke: { show: true, width: 2, colors: ['#fff'] },
            labels: [],
            series: [],
            plotOptions: {
                pie: {
                    donut: {
                        size: '70%',
                        labels: {
                            show: true,
                            total: {
                                show: true,
                                label: 'Orders',
                                formatter: w => {
                                    return w.globals.seriesTotals.reduce((a, b) => a + b, 0).toLocaleString();
                                }
                            }
                        }
                    }
                }
            },
            dataLabels: { enabled: false },
            legend: {
                position: 'bottom',
                horizontalAlign: 'center'
            },
            tooltip: {
                y: { formatter: val => `${val.toLocaleString()} Orders` }
            }
        };
        paymentModeChart = new ApexCharts(document.getElementById('payment-mode-chart'), paymentModeOptions);
        paymentModeChart.render();
    }

    // 6. Update Charts Data
    function updateCharts(filteredData) {
        if (filteredData.length === 0) {
            // Reset series
            trendChart.updateSeries([]);
            categorySalesChart.updateSeries([{ data: [] }]);
            categoryProfitChart.updateSeries([{ data: [] }]);
            topProductsChart.updateSeries([{ data: [] }]);
            salesRepChart.updateSeries([{ data: [] }]);
            paymentModeChart.updateSeries([]);
            return;
        }

        // A. Update Monthly Trend Chart
        const monthsMap = {};
        filteredData.forEach(d => {
            const date = new Date(d['Order Date']);
            // E.g. "2025-05" for sorting, but "May 25" for display
            const sortKey = d['Order Date'].substring(0, 7);
            const label = date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
            
            if (!monthsMap[sortKey]) {
                monthsMap[sortKey] = { label, sales: 0, revenue: 0 };
            }
            monthsMap[sortKey].sales += d['Total Sales'];
            monthsMap[sortKey].revenue += d['Revenue'];
        });

        const sortedMonths = Object.keys(monthsMap).sort();
        const trendX = sortedMonths.map(key => monthsMap[key].label);
        const trendSalesSeries = sortedMonths.map(key => parseFloat(monthsMap[key].sales.toFixed(2)));
        const trendRevenueSeries = sortedMonths.map(key => parseFloat(monthsMap[key].revenue.toFixed(2)));

        trendChart.updateOptions({
            xaxis: { categories: trendX }
        });
        trendChart.updateSeries([
            { name: 'Sales', type: 'area', data: trendSalesSeries },
            { name: 'Revenue', type: 'line', data: trendRevenueSeries }
        ]);

        // B. Update Sales by Category Chart
        const catSalesMap = {};
        filteredData.forEach(d => {
            const cat = d['Product Category'];
            catSalesMap[cat] = (catSalesMap[cat] || 0) + d['Total Sales'];
        });
        const sortedCats = Object.keys(catSalesMap).sort((a,b) => catSalesMap[b] - catSalesMap[a]);
        const catSalesData = sortedCats.map(cat => parseFloat(catSalesMap[cat].toFixed(2)));

        categorySalesChart.updateOptions({
            xaxis: { categories: sortedCats }
        });
        categorySalesChart.updateSeries([{ name: 'Total Sales', data: catSalesData }]);

        // C. Update Profit by Category Chart
        const catProfitMap = {};
        filteredData.forEach(d => {
            const cat = d['Product Category'];
            catProfitMap[cat] = (catProfitMap[cat] || 0) + d['Profit'];
        });
        // Line up with the same categories
        const catProfitData = sortedCats.map(cat => parseFloat(catProfitMap[cat].toFixed(2)));

        categoryProfitChart.updateOptions({
            xaxis: { categories: sortedCats }
        });
        categoryProfitChart.updateSeries([{ name: 'Profit', data: catProfitData }]);

        // D. Update Top 10 Products by Revenue
        const prodRevenueMap = {};
        filteredData.forEach(d => {
            const prod = d['Product Name'];
            prodRevenueMap[prod] = (prodRevenueMap[prod] || 0) + d['Revenue'];
        });
        const topProducts = Object.keys(prodRevenueMap)
            .sort((a,b) => prodRevenueMap[b] - prodRevenueMap[a])
            .slice(0, 10);
        const topProductsData = topProducts.map(prod => parseFloat(prodRevenueMap[prod].toFixed(2)));

        topProductsChart.updateOptions({
            yaxis: { categories: topProducts }
        });
        topProductsChart.updateSeries([{ name: 'Revenue', data: topProductsData }]);

        // E. Update Revenue by Sales Representative
        const repRevenueMap = {};
        filteredData.forEach(d => {
            const rep = d['Sales Representative'];
            repRevenueMap[rep] = (repRevenueMap[rep] || 0) + d['Revenue'];
        });
        const sortedReps = Object.keys(repRevenueMap).sort((a,b) => repRevenueMap[b] - repRevenueMap[a]);
        const repRevenueData = sortedReps.map(rep => parseFloat(repRevenueMap[rep].toFixed(2)));

        salesRepChart.updateOptions({
            xaxis: { categories: sortedReps }
        });
        salesRepChart.updateSeries([{ name: 'Revenue', data: repRevenueData }]);

        // F. Update Payment Mode Distribution
        const paymentMap = {};
        filteredData.forEach(d => {
            const p = d['Payment Mode'];
            paymentMap[p] = (paymentMap[p] || 0) + 1; // Order volume distribution
        });
        const sortedPayments = Object.keys(paymentMap).sort();
        const paymentData = sortedPayments.map(p => paymentMap[p]);

        paymentModeChart.updateOptions({
            labels: sortedPayments
        });
        paymentModeChart.updateSeries(paymentData);
    }

    // 7. Interactive SVG US Map Logic
    function initMapLogic() {
        const regionPaths = document.querySelectorAll('.map-region-path');
        const legendPills = document.querySelectorAll('.legend-pill');

        const toggleRegionFilter = (regionName) => {
            const checkbox = document.querySelector(`.slicer-body input[value="${regionName}"][data-type="regions"]`);
            
            if (filters.regions.has(regionName)) {
                filters.regions.delete(regionName);
                if (checkbox) checkbox.checked = false;
            } else {
                filters.regions.add(regionName);
                if (checkbox) checkbox.checked = true;
            }

            updateMapRegionSelectionVisuals();
            onFilterChange();
        };

        regionPaths.forEach(path => {
            path.addEventListener('click', () => {
                const region = path.getAttribute('data-region');
                toggleRegionFilter(region);
            });
        });

        legendPills.forEach(pill => {
            pill.addEventListener('click', () => {
                const region = pill.textContent.trim();
                toggleRegionFilter(region);
            });
        });
    }

    // Sync visual classes on map paths & legend pills based on filter state
    function updateMapRegionSelectionVisuals() {
        const regionPaths = document.querySelectorAll('.map-region-path');
        const legendPills = document.querySelectorAll('.legend-pill');

        regionPaths.forEach(path => {
            const region = path.getAttribute('data-region');
            if (filters.regions.size > 0 && filters.regions.has(region)) {
                path.classList.add('selected', 'active');
            } else {
                path.classList.remove('selected', 'active');
            }
        });

        legendPills.forEach(pill => {
            const region = pill.textContent.trim();
            if (filters.regions.size > 0 && filters.regions.has(region)) {
                pill.classList.add('active');
            } else {
                pill.classList.remove('active');
            }
        });
    }

    // Calculate map region heatmap opacity based on current Sales figures
    function updateMapColors(filteredData) {
        const regionSales = { West: 0, Central: 0, South: 0, East: 0 };
        filteredData.forEach(d => {
            const r = d['Region'];
            if (regionSales.hasOwnProperty(r)) {
                regionSales[r] += d['Total Sales'];
            }
        });

        const maxSales = Math.max(...Object.values(regionSales));

        document.querySelectorAll('.map-region-path').forEach(path => {
            const region = path.getAttribute('data-region');
            const sales = regionSales[region] || 0;
            
            // Heatmap calculation: fill opacity between 0.35 and 1.0 based on percentage of max sales
            let opacity = 0.25;
            if (maxSales > 0) {
                opacity = 0.25 + (sales / maxSales) * 0.75;
            }
            path.style.fillOpacity = opacity;
        });
    }

    // 8. Automated Business Insights Generator
    function updateInsights(filteredData) {
        const container = document.getElementById('insights-container');
        if (filteredData.length === 0) {
            container.innerHTML = `
                <div class="insight-item" style="grid-column: 1 / -1; justify-content: center;">
                    <span class="insight-text">No data matches the selected filters to generate business insights.</span>
                </div>`;
            return;
        }

        // A. Best selling product (highest quantity)
        const prodQty = {};
        // B. Highest revenue category
        const catRev = {};
        // C. Lowest performing category (lowest sales volume)
        const catSales = {};
        // D. Top performing region (highest sales)
        const regionSales = {};
        // E. Highest profit month
        const monthProfit = {};
        
        filteredData.forEach(d => {
            // Product Qty
            const prod = d['Product Name'];
            prodQty[prod] = (prodQty[prod] || 0) + d['Quantity Sold'];
            
            // Category Rev
            const cat = d['Product Category'];
            catRev[cat] = (catRev[cat] || 0) + d['Revenue'];
            catSales[cat] = (catSales[cat] || 0) + d['Total Sales'];
            
            // Region Sales
            const region = d['Region'];
            regionSales[region] = (regionSales[region] || 0) + d['Total Sales'];
            
            // Profit Month
            const month = d['Order Date'].substring(0, 7); // YYYY-MM
            monthProfit[month] = (monthProfit[month] || 0) + d['Profit'];
        });

        const bestSellingProduct = Object.keys(prodQty).sort((a,b) => prodQty[b] - prodQty[a])[0];
        const highestRevenueCategory = Object.keys(catRev).sort((a,b) => catRev[b] - catRev[a])[0];
        const topPerformingRegion = Object.keys(regionSales).sort((a,b) => regionSales[b] - regionSales[a])[0];
        const lowestCategory = Object.keys(catSales).sort((a,b) => catSales[a] - catSales[b])[0];

        // Format Best Profit Month
        const bestMonthKey = Object.keys(monthProfit).sort((a,b) => monthProfit[b] - monthProfit[a])[0];
        const bestMonthDate = new Date(bestMonthKey + "-02"); // Avoid timezone offsets
        const bestMonthName = bestMonthDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

        // Growth rate
        const datesSorted = [...filteredData].sort((a, b) => a['Order Date'].localeCompare(b['Order Date']));
        const halfCount = Math.floor(datesSorted.length / 2);
        let growthText = 'N/A';
        let growthClass = 'insight-item';
        
        if (halfCount > 0) {
            const s1 = datesSorted.slice(0, halfCount).reduce((a,c) => a + c['Total Sales'], 0);
            const s2 = datesSorted.slice(halfCount).reduce((a,c) => a + c['Total Sales'], 0);
            const growthRate = s1 > 0 ? ((s2 - s1) / s1) * 100 : 0;
            growthText = (growthRate >= 0 ? '+' : '') + growthRate.toFixed(1) + '%';
            if (growthRate > 5) {
                growthClass = 'insight-item insight-item-emerald';
            } else if (growthRate < -5) {
                growthClass = 'insight-item insight-item-orange';
            }
        }

        container.innerHTML = `
            <div class="insight-item">
                <i data-lucide="award"></i>
                <div>
                    <div class="insight-title">Best-Selling Product</div>
                    <div class="insight-text"><strong>${bestSellingProduct}</strong> had the highest demand, with a total of <strong>${prodQty[bestSellingProduct]} units</strong> sold.</div>
                </div>
            </div>
            <div class="insight-item insight-item-emerald">
                <i data-lucide="trending-up"></i>
                <div>
                    <div class="insight-title">Highest Revenue Category</div>
                    <div class="insight-text"><strong>${highestRevenueCategory}</strong> generated the most revenue, totaling <strong>${formatCurrency(catRev[highestRevenueCategory])}</strong>.</div>
                </div>
            </div>
            <div class="insight-item">
                <i data-lucide="map"></i>
                <div>
                    <div class="insight-title">Top-Performing Region</div>
                    <div class="insight-text">The <strong>${topPerformingRegion}</strong> region led in sales, accounting for <strong>${formatCurrency(regionSales[topPerformingRegion])}</strong>.</div>
                </div>
            </div>
            <div class="insight-item insight-item-purple">
                <i data-lucide="calendar"></i>
                <div>
                    <div class="insight-title">Highest Profit Month</div>
                    <div class="insight-text"><strong>${bestMonthName}</strong> recorded the highest profitability, generating <strong>${formatCurrency(monthProfit[bestMonthKey])}</strong>.</div>
                </div>
            </div>
            <div class="${growthClass}">
                <i data-lucide="activity"></i>
                <div>
                    <div class="insight-title">Sales Period Growth</div>
                    <div class="insight-text">The Sales growth rate between the first and second halves of the filtered period is <strong>${growthText}</strong>.</div>
                </div>
            </div>
            <div class="insight-item insight-item-orange">
                <i data-lucide="alert-triangle"></i>
                <div>
                    <div class="insight-title">Lowest Performing Category</div>
                    <div class="insight-text"><strong>${lowestCategory}</strong> lags in sales volume with only <strong>${formatCurrency(catSales[lowestCategory])}</strong> generated.</div>
                </div>
            </div>
        `;
        
        lucide.createIcons();
    }

    // 9. Detailed Table rendering & interaction
    function initTableLogic() {
        // Search Input
        const searchInput = document.getElementById('table-search');
        searchInput.addEventListener('input', (e) => {
            tableState.searchQuery = e.target.value.toLowerCase().trim();
            tableState.currentPage = 1;
            updateTable(getFilteredData());
        });

        // Page Size select
        const pageSizeSelect = document.getElementById('page-size');
        pageSizeSelect.addEventListener('change', (e) => {
            tableState.pageSize = parseInt(e.target.value);
            tableState.currentPage = 1;
            updateTable(getFilteredData());
        });

        // Sorting Headers
        document.querySelectorAll('#sales-table th.sortable').forEach(th => {
            th.addEventListener('click', () => {
                const sortBy = th.getAttribute('data-sort');
                
                // Toggle direction if clicking the same header
                if (tableState.sortBy === sortBy) {
                    tableState.sortDesc = !tableState.sortDesc;
                } else {
                    tableState.sortBy = sortBy;
                    tableState.sortDesc = true; // default descending for new sorting
                }
                
                // Reset visual indicators
                document.querySelectorAll('#sales-table th svg').forEach(icon => {
                    icon.setAttribute('data-lucide', 'chevrons-up-down');
                });
                
                const myIcon = th.querySelector('svg');
                if (tableState.sortDesc) {
                    myIcon.setAttribute('data-lucide', 'chevron-down');
                } else {
                    myIcon.setAttribute('data-lucide', 'chevron-up');
                }
                
                lucide.createIcons();
                updateTable(getFilteredData());
            });
        });
    }

    function updateTable(filteredData) {
        // A. Filter data based on search bar
        let records = [...filteredData];
        if (tableState.searchQuery) {
            records = records.filter(r => {
                return (
                    r['Order ID'].toLowerCase().includes(tableState.searchQuery) ||
                    r['Product Name'].toLowerCase().includes(tableState.searchQuery) ||
                    r['Customer Name'].toLowerCase().includes(tableState.searchQuery) ||
                    r['Region'].toLowerCase().includes(tableState.searchQuery) ||
                    r['State'].toLowerCase().includes(tableState.searchQuery) ||
                    r['Sales Representative'].toLowerCase().includes(tableState.searchQuery)
                );
            });
        }

        // B. Sort records
        records.sort((a, b) => {
            let valA = a[tableState.sortBy];
            let valB = b[tableState.sortBy];

            if (typeof valA === 'string') {
                return tableState.sortDesc ? valB.localeCompare(valA) : valA.localeCompare(valB);
            } else {
                // Numeric or date
                return tableState.sortDesc ? valB - valA : valA - valB;
            }
        });

        // C. Paginate
        const totalRecords = records.length;
        const totalPages = Math.ceil(totalRecords / tableState.pageSize) || 1;
        
        // Boundaries checks
        if (tableState.currentPage > totalPages) tableState.currentPage = totalPages;
        if (tableState.currentPage < 1) tableState.currentPage = 1;

        const startIndex = (tableState.currentPage - 1) * tableState.pageSize;
        const endIndex = Math.min(startIndex + tableState.pageSize, totalRecords);
        const paginatedRecords = records.slice(startIndex, endIndex);

        // D. Draw table rows
        const tbody = document.getElementById('table-body');
        tbody.innerHTML = '';

        if (paginatedRecords.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="8" style="text-align: center; color: var(--text-muted);">No transaction records found matching active filters and query.</td>
                </tr>`;
        } else {
            paginatedRecords.forEach(r => {
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td style="font-weight: 600;">${r['Order ID']}</td>
                    <td>${r['Order Date']}</td>
                    <td style="max-width: 200px; overflow: hidden; text-overflow: ellipsis;" title="${r['Product Name']}">${r['Product Name']}</td>
                    <td>${r['Customer Name']}</td>
                    <td>${r['Quantity Sold']}</td>
                    <td>${formatCurrency(r['Total Sales'])}</td>
                    <td style="color: var(--color-revenue); font-weight: 500;">${formatCurrency(r['Revenue'])}</td>
                    <td style="color: ${r['Profit'] >= 0 ? 'var(--color-revenue)' : '#ef4444'}; font-weight: 500;">${formatCurrency(r['Profit'])}</td>
                `;
                tbody.appendChild(tr);
            });
        }

        // E. Showing text
        const showingText = document.getElementById('table-showing-text');
        if (totalRecords === 0) {
            showingText.textContent = 'Showing 0 to 0 of 0 entries';
        } else {
            showingText.textContent = `Showing ${startIndex + 1} to ${endIndex} of ${formatNumber(totalRecords)} entries`;
        }

        // F. Draw Pagination Controls
        const paginationContainer = document.getElementById('pagination-controls');
        paginationContainer.innerHTML = '';

        // Previous button
        const prevBtn = document.createElement('button');
        prevBtn.className = 'page-btn';
        prevBtn.textContent = 'Prev';
        prevBtn.disabled = tableState.currentPage === 1;
        prevBtn.addEventListener('click', () => {
            tableState.currentPage--;
            updateTable(filteredData);
        });
        paginationContainer.appendChild(prevBtn);

        // Dynamic page numbers (Show max 5 page buttons around active page)
        const maxVisiblePages = 5;
        let startPage = Math.max(1, tableState.currentPage - Math.floor(maxVisiblePages / 2));
        let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
        
        if (endPage - startPage + 1 < maxVisiblePages) {
            startPage = Math.max(1, endPage - maxVisiblePages + 1);
        }

        for (let i = startPage; i <= endPage; i++) {
            const pageBtn = document.createElement('button');
            pageBtn.className = `page-btn ${tableState.currentPage === i ? 'active' : ''}`;
            pageBtn.textContent = i;
            pageBtn.addEventListener('click', () => {
                tableState.currentPage = i;
                updateTable(filteredData);
            });
            paginationContainer.appendChild(pageBtn);
        }

        // Next button
        const nextBtn = document.createElement('button');
        nextBtn.className = 'page-btn';
        nextBtn.textContent = 'Next';
        nextBtn.disabled = tableState.currentPage === totalPages;
        nextBtn.addEventListener('click', () => {
            tableState.currentPage++;
            updateTable(filteredData);
        });
        paginationContainer.appendChild(nextBtn);
    }

    // 10. Data Export (CSV Conversion & Download)
    function initExportCsv() {
        document.getElementById('export-csv').addEventListener('click', () => {
            const filtered = getFilteredData();
            if (filtered.length === 0) {
                alert('No data available to export.');
                return;
            }

            // Headers
            const headers = Object.keys(filtered[0]);
            let csvContent = headers.join(',') + '\n';

            // Rows
            filtered.forEach(row => {
                const formattedRow = headers.map(header => {
                    let field = row[header];
                    // Handle strings with commas
                    if (typeof field === 'string' && field.includes(',')) {
                        return `"${field}"`;
                    }
                    return field;
                });
                csvContent += formattedRow.join(',') + '\n';
            });

            // Trigger Download
            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.setAttribute('href', url);
            link.setAttribute('download', `sales_dashboard_export_${new Date().toISOString().split('T')[0]}.csv`);
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        });
    }

    // 11. Modal Setup for DAX Formulas
    function initDaxModal() {
        const modal = document.getElementById('dax-modal');
        const showBtn = document.getElementById('show-dax-btn');
        const closeBtn = document.getElementById('close-dax-btn');

        showBtn.addEventListener('click', () => {
            modal.style.display = 'flex';
        });

        closeBtn.addEventListener('click', () => {
            modal.style.display = 'none';
        });

        // Close when clicking outside content
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.style.display = 'none';
            }
        });
    }

    // --- MAIN INITIALIZATION SEQUENCE ---
    // A. Init filters setup (populates DOM options)
    initFilters();

    // B. Init Chart objects (ApexCharts configuration)
    initCharts();

    // C. Setup interactive map click bindings
    initMapLogic();

    // D. Setup table search, sort & page controls
    initTableLogic();

    // E. Setup Export buttons
    initExportCsv();

    // F. Setup Modal for DAX
    initDaxModal();

    // G. Run the initial draw
    onFilterChange();
});
