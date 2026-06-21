import csv
import json
import random
import os
from datetime import datetime, timedelta

def generate_data(num_records=1000):
    start_date = datetime(2025, 1, 1)
    end_date = datetime(2026, 6, 20)
    delta_days = (end_date - start_date).days
    
    categories = {
        "Technology": {
            "Smartphones": 950,
            "Laptops": 1450,
            "Monitors": 350,
            "Tablets": 550,
            "Accessories": 45
        },
        "Office Supplies": {
            "Paper": 15,
            "Binders": 12,
            "Pens & Markers": 6,
            "Envelopes": 9,
            "Storage Boxes": 35
        },
        "Furniture": {
            "Office Chairs": 280,
            "Desks": 450,
            "Bookshelves": 220,
            "Filing Cabinets": 180,
            "Table Lamps": 60
        },
        "Apparel": {
            "T-shirts": 28,
            "Jackets": 110,
            "Sneakers": 90,
            "Backpacks": 65,
            "Socks": 12
        }
    }

    regions = {
        "East": {
            "states": {
                "New York": ["New York City", "Buffalo", "Rochester"],
                "Massachusetts": ["Boston", "Worcester"],
                "Pennsylvania": ["Philadelphia", "Pittsburgh"]
            },
            "reps": ["Sarah Jenkins", "Robert Chen"]
        },
        "West": {
            "states": {
                "California": ["Los Angeles", "San Francisco", "San Diego", "Sacramento"],
                "Washington": ["Seattle", "Spokane"],
                "Oregon": ["Portland", "Eugene"]
            },
            "reps": ["Michael Chang", "Jessica Taylor"]
        },
        "Central": {
            "states": {
                "Illinois": ["Chicago", "Springfield"],
                "Texas": ["Houston", "Austin", "Dallas", "San Antonio"],
                "Ohio": ["Columbus", "Cleveland"]
            },
            "reps": ["David Miller", "Emma Rodriguez"]
        },
        "South": {
            "states": {
                "Florida": ["Miami", "Orlando", "Tampa"],
                "Georgia": ["Atlanta", "Savannah"],
                "North Carolina": ["Charlotte", "Raleigh"]
            },
            "reps": ["James Wilson", "Amanda Martinez"]
        }
    }

    payment_modes = ["Credit Card", "PayPal", "Bank Transfer", "Cash"]
    
    customers = [
        ("Acme Corporation", "CUST-1001"),
        ("Global Industries", "CUST-1002"),
        ("TechStart LLC", "CUST-1003"),
        ("Alpha Retailers", "CUST-1004"),
        ("Omega Solutions", "CUST-1005"),
        ("Nexus Ventures", "CUST-1006"),
        ("Apex Solutions", "CUST-1007"),
        ("Pinnacle Group", "CUST-1008"),
        ("Summit Enterprises", "CUST-1009"),
        ("Beacon Systems", "CUST-1010"),
        ("John Doe", "CUST-5001"),
        ("Jane Smith", "CUST-5002"),
        ("Michael Johnson", "CUST-5003"),
        ("Emily Davis", "CUST-5004"),
        ("David Wilson", "CUST-5005"),
        ("Sarah Connor", "CUST-5006"),
        ("James Carter", "CUST-5007"),
        ("Patricia Green", "CUST-5008"),
        ("Robert Vance", "CUST-5009"),
        ("Linda Taylor", "CUST-5010")
    ]

    records = []
    
    for i in range(num_records):
        order_id = f"ORD-{10000 + i}"
        
        # Distribute dates with seasonal peaks (November/December and end of quarters)
        # Random day offset
        day_offset = random.randint(0, delta_days)
        order_date = start_date + timedelta(days=day_offset)
        
        # Apply seasonal boost factors
        month = order_date.month
        boost = 1.0
        if month in [11, 12]:
            boost = 1.4  # Holiday boost
        elif month in [3, 6, 9]:
            boost = 1.15  # End of quarter boost
        
        # Determine product and pricing
        category = random.choice(list(categories.keys()))
        product = random.choice(list(categories[category].keys()))
        base_price = categories[category][product]
        
        # Add slight fluctuation to unit price
        unit_price = round(base_price * random.uniform(0.95, 1.05), 2)
        
        # Adjust quantity based on item category cost
        if category == "Technology" or product in ["Office Chairs", "Desks"]:
            qty = random.choices([1, 2, 3, 4], weights=[60, 25, 10, 5])[0]
        elif category == "Office Supplies" or product == "Socks":
            qty = random.randint(3, 15)
        else:
            qty = random.randint(1, 5)
        
        # Seasonal discount chances
        if boost > 1.2:
            discount = random.choices([0, 5, 10, 15, 20, 25], weights=[20, 20, 30, 15, 10, 5])[0]
        else:
            discount = random.choices([0, 5, 10, 15], weights=[50, 30, 15, 5])[0]
            
        total_sales = round(qty * unit_price, 2)
        revenue = round(total_sales * (1 - discount / 100.0), 2)
        
        # Cost structures per category
        cost_factors = {
            "Technology": 0.65,
            "Office Supplies": 0.40,
            "Furniture": 0.70,
            "Apparel": 0.50
        }
        # Add random cost variance
        cost_factor = cost_factors[category] * random.uniform(0.9, 1.1)
        # Ensure cost is at least 30% and at most 85% of total sales before discount
        cost_factor = max(0.3, min(0.85, cost_factor))
        cost = round(total_sales * cost_factor, 2)
        
        profit = round(revenue - cost, 2)
        
        # Customer selection
        customer_name, customer_id = random.choice(customers)
        
        # Geography selection
        region = random.choice(list(regions.keys()))
        state = random.choice(list(regions[region]["states"].keys()))
        city = random.choice(regions[region]["states"][state])
        
        # Representative
        rep = random.choice(regions[region]["reps"])
        
        # Payment mode
        payment = random.choices(payment_modes, weights=[45, 25, 20, 10])[0] # CC is most popular
        
        records.append({
            "Order ID": order_id,
            "Order Date": order_date.strftime("%Y-%m-%d"),
            "Customer Name": customer_name,
            "Customer ID": customer_id,
            "Product Name": product,
            "Product Category": category,
            "Region": region,
            "State": state,
            "City": city,
            "Sales Representative": rep,
            "Quantity Sold": qty,
            "Unit Price": unit_price,
            "Discount (%)": discount,
            "Total Sales": total_sales,
            "Revenue": revenue,
            "Profit": profit,
            "Cost": cost,
            "Payment Mode": payment
        })
        
    # Sort by date
    records.sort(key=lambda x: x["Order Date"])
    
    # Save CSV
    csv_path = "sales_dataset.csv"
    with open(csv_path, mode="w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=records[0].keys())
        writer.writeheader()
        writer.writerows(records)
    print(f"Dataset saved to CSV: {os.path.abspath(csv_path)}")
    
    # Save JS Data
    js_path = "data.js"
    with open(js_path, mode="w", encoding="utf-8") as f:
        f.write("// Preloaded sales dataset\n")
        f.write("const rawSalesData = ")
        json.dump(records, f, indent=2)
        f.write(";\n")
    print(f"Dataset saved to JS: {os.path.abspath(js_path)}")

if __name__ == "__main__":
    generate_data(1000)
