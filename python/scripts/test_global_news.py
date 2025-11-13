import sys
import os

sys.path.append(os.path.join(os.path.dirname(__file__), "tradingagents"))

from tradingagents.dataflows.alpha_vantage import get_global_news

# Test the get_global_news function
try:
    print("Testing get_global_news function...")
    result = get_global_news("2024-01-15", look_back_days=1, limit=3)
    print("Success! Result:")
    print(result[:500] + "..." if len(str(result)) > 500 else result)
except Exception as e:
    print(f"Error: {e}")
    import traceback

    traceback.print_exc()
