# Sales & Revenue Analysis Dashboard

A professional, fully-interactive business intelligence dashboard simulating a premium Power BI desktop application. It features real-time dynamic KPI cards, interactive cross-filtering, category and regional trends, customizable slicers, custom SVG choropleth mapping, automated business insights, export functionality, and a detailed pagination grid.

---

## Getting Started

Since this project has zero external package dependencies (all UI modules are rendered directly in the client browser via reliable CDNs), you can run it instantly using any of the following methods:

### Method 1: Double-Click (Zero Setup)
Simply open the folder and double-click **`index.html`** to load the dashboard directly in your web browser. 
*(Note: To avoid browser CORS security restrictions when loading local files, we compile the generated mock data directly into `data.js` which is loaded synchronously).*

### Method 2: Lightweight Python Server (Recommended)
You can run a local HTTP server using the pre-configured runner script.
1. Run the Python runner script:
   ```bash
   python run_server.py
   ```
2. Your default web browser will automatically open to: `http://localhost:8000/index.html`

---

## Project Structure

- `index.html`: Holds the dashboard markup, grid structure, slicers container, interactive regional map, and card layout.
- `style.css`: Contains CSS rules defining visual components (shadows, fonts, transitions, SVG map highlights, buttons, and custom layout styling).
- `app.js`: Contains state engine controlling cross-filters, metric recalculations, table paginator, CSV exporter, and ApexCharts renderer.
- `data.js`: Holds pre-calculated transaction rows for instant dashboard rendering.
- `sales_dataset.csv`: The raw CSV dataset (1,000 rows) with all fields, ready for ingestion into Power BI, Excel, or databases.
- `generate_data.py`: A Python script that creates the synthetic transactions. You can adjust the number of rows or re-run it using `python generate_data.py`.

---

## Power BI / DAX Guide

If you want to replicate this dashboard in **Power BI Desktop**, import the generated `sales_dataset.csv` file, then create the following DAX Measures in your dataset model:

### 1. Total Sales
```dax
Total Sales = SUM('sales_dataset'[Total Sales])
```
*Visual Recommendation: KPI Card*

### 2. Total Revenue
```dax
Total Revenue = SUM('sales_dataset'[Revenue])
```
*Visual Recommendation: KPI Card*

### 3. Total Profit
```dax
Total Profit = SUM('sales_dataset'[Profit])
```
*Visual Recommendation: KPI Card*

### 4. Total Orders
```dax
Total Orders = DISTINCTCOUNT('sales_dataset'[Order ID])
```
*Visual Recommendation: KPI Card*

### 5. Average Order Value
```dax
Average Order Value = DIVIDE([Total Sales], [Total Orders])
```
*Visual Recommendation: KPI Card*

### 6. Profit Margin (%)
```dax
Profit Margin = DIVIDE([Total Profit], [Total Revenue])
```
*Visual Recommendation: KPI Card (Format as Percentage)*

---

## Mapping Dashboard Visuals in Power BI Desktop

1. **KPI Cards Row**: Place 6 **Card** or **New Card (Preview)** visuals at the top of the canvas, bound respectively to each of the 6 DAX measures above.
2. **Monthly Sales & Revenue Trend**: Drag a **Line and Stacked Column Chart** (or **Line and Clustered Column Chart**).
   - *X-axis*: `Order Date` (grouped by Year & Month)
   - *Column y-axis*: `Total Sales`
   - *Line y-axis*: `Total Revenue`
3. **Sales by Product Category**: Drag a **Clustered Bar Chart**.
   - *Y-axis*: `Product Category`
   - *X-axis*: `Total Sales`
4. **Top 10 Products by Revenue**: Drag a **Clustered Bar Chart**.
   - *Y-axis*: `Product Name`
   - *X-axis*: `Total Revenue`
   - *Filters pane*: Add `Product Name` -> Top N -> Top 10 by `Total Revenue`.
5. **Sales by Region**: Drag a **Filled Map** or **Map**.
   - *Location*: `State` (or group by `Region`)
   - *Bubble size / Color saturation*: `Total Sales`
6. **Profit by Category**: Drag a **Clustered Column Chart**.
   - *X-axis*: `Product Category`
   - *Y-axis*: `Total Profit`
7. **Revenue by Sales Representative**: Drag a **Clustered Column Chart**.
   - *X-axis*: `Sales Representative`
   - *Y-axis*: `Total Revenue`
8. **Payment Mode Distribution**: Drag a **Donut Chart** or **Pie Chart**.
   - *Legend*: `Payment Mode`
   - *Values*: `Order ID` (set to Count or Count Distinct)
9. **Slicers Panel**: Add **Slicer** visuals for `Order Date` (Between slider), `Product Category` (Vertical list), `Region` (Tile), `State` (Dropdown), `Sales Representative` (Dropdown), and `Payment Mode` (Tile).
10. **Detailed Table**: Add a **Table** visual containing the fields: `Order ID`, `Order Date`, `Product Name`, `Customer Name`, `Quantity Sold`, `Total Sales`, `Revenue`, and `Profit`.
