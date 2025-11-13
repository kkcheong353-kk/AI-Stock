import requests
import os
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

# Get API key from environment
API_KEY = os.getenv("ALPHA_VANTAGE_API_KEY")
if not API_KEY:
    print("Error: ALPHA_VANTAGE_API_KEY not found in .env file")
    exit(1)

# Alpha Vantage API base URL
BASE_URL = "https://www.alphavantage.co/query"


# Function to test news sentiment API
def test_alpha_vantage_news():
    # Parameters for NEWS_SENTIMENT function
    params = {
        "function": "NEWS_SENTIMENT",
        "tickers": "NVDA",  # Test with NVDA ticker
        "apikey": API_KEY,
        "limit": 5,  # Limit to 5 articles for testing
    }

    try:
        print("Testing Alpha Vantage NEWS_SENTIMENT API...")
        response = requests.get(BASE_URL, params=params)
        response.raise_for_status()  # Raise exception for bad status codes

        data = response.json()

        # Check if we got valid data
        if "feed" in data:
            print(f"Success! Retrieved {len(data['feed'])} news articles.")
            # Print first article title if available
            if data["feed"]:
                print(f"Sample article: {data['feed'][0]['title']}")
        elif "Information" in data:
            print(f"API Response: {data['Information']}")
        elif "Error Message" in data:
            print(f"API Error: {data['Error Message']}")
        else:
            print(f"Unexpected response: {data}")

    except requests.exceptions.RequestException as e:
        print(f"Request failed: {e}")
    except ValueError as e:
        print(f"JSON parsing failed: {e}")


if __name__ == "__main__":
    test_alpha_vantage_news()
