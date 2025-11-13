from langchain_core.prompts import ChatPromptTemplate, MessagesPlaceholder
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.tools import tool
import os
from dotenv import load_dotenv

# 加載環境變數
load_dotenv()

# 設置 Google AI API 金鑰（請確保環境變數已設置）
# os.environ["GOOGLE_API_KEY"] = "your-google-api-key-here"

# === 定義工具函數 ===


@tool
def get_stock_data(ticker: str, start_date: str, end_date: str) -> str:
    """
    獲取指定股票的歷史數據。

    Args:
        ticker: 股票代碼，如 'AAPL'
        start_date: 開始日期，格式為 'YYYY-MM-DD'
        end_date: 結束日期，格式為 'YYYY-MM-DD'

    Returns:
        股票數據的字符串表示
    """
    # 模擬獲取數據（實際應用中應連接到真實的數據源，如 yfinance 或 Alpha Vantage）
    return f"模擬股票數據：{ticker} 從 {start_date} 到 {end_date}。價格範圍：$150-$200，趨勢：上漲。"


# 創建工具列表
tools = [get_stock_data]

# 定義系統訊息（包含變數）- 修改為強制調用工具
system_message = "你是一個交易助手。當前日期是 {current_date}，分析股票 {ticker}。你必須先使用 get_stock_data 工具獲取過去一年的股票數據，然後基於數據分析趨勢。不要詢問用戶，直接使用工具。使用工具：{tool_names}。"

# 創建模板
prompt = ChatPromptTemplate.from_messages(
    [
        ("system", system_message),
        MessagesPlaceholder(variable_name="messages"),  # 用於插入歷史訊息
    ]
)

# 部分填充變數
prompt = prompt.partial(
    current_date="2023-10-01",
    ticker="AAPL",
    tool_names="get_stock_data, get_indicators",
)

# 模擬輸入訊息
messages = [{"role": "user", "content": "分析 AAPL 的趨勢。"}]

# 最終提示（格式化後）
formatted_prompt = prompt.format_messages(messages=messages)
print("=== 格式化後的提示 ===")
print(formatted_prompt)
print("\n" + "=" * 50 + "\n")

# === 新增：LLM INVOKE 示例 ===

# 創建 LLM 實例（使用 Google Gemini）
llm = ChatGoogleGenerativeAI(
    model="gemini-2.0-flash-lite",
    temperature=0.7,
    max_tokens=500,  # 使用快速且免費的模型
)

# 創建鏈：提示 + 綁定工具的 LLM
chain = prompt | llm.bind_tools(tools)

print("=== 鏈創建完成 ===")
print(f"鏈類型: {type(chain)}")
print(
    f"鏈包含的組件: {[type(component).__name__ for component in chain.steps] if hasattr(chain, 'steps') else 'N/A'}"
)
print("\n" + "=" * 50 + "\n")

# 執行鏈的 invoke
print("=== 開始執行 chain.invoke() ===")
try:
    result = chain.invoke(messages)
    print("=== INVOKE 成功完成 ===")
    print(f"結果類型: {type(result)}")
    print(f"結果內容: {result.content}")
    # print(f"結果其他屬性: {dir(result)}")

    # 如果有工具調用，顯示它們
    if hasattr(result, "tool_calls") and result.tool_calls:
        print(f"工具調用: {result.tool_calls}")

        # 實際執行工具調用
        print("\n=== 執行工具調用 ===")
        for tool_call in result.tool_calls:
            tool_name = tool_call["name"]
            tool_args = tool_call["args"]
            print(f"調用工具: {tool_name}，參數: {tool_args}")

            if tool_name == "get_stock_data":
                # 正確調用工具：使用 .invoke() 方法
                tool_result = get_stock_data.invoke(tool_args)
                print(f"工具執行結果: {tool_result}")

                # === 新增：將工具結果加回訊息，重新 invoke 以獲取分析 ===
                print("\n=== 重新 invoke 以獲取趨勢分析 ===")
                messages.append(
                    {
                        "role": "assistant",
                        "content": "",
                        "tool_calls": result.tool_calls,
                    }
                )  # 添加工具調用
                messages.append(
                    {
                        "role": "tool",
                        "content": str(tool_result),
                        "tool_call_id": tool_call["id"],
                    }
                )  # 添加工具結果

                # 重新 invoke 以獲取基於數據的分析
                final_result = chain.invoke(messages)
                print(f"最終分析結果: {final_result.content}")
    else:
        print("無工具調用")

except Exception as e:
    print(f"=== INVOKE 失敗 ===\n錯誤: {e}")
    print("請檢查 GOOGLE_API_KEY 是否正確設置，或網路連接是否正常")
    print("Gemini API 免費額度有限，可能需要升級或等待重置")

# print("\n" + "=" * 50 + "\n")

# # === 額外示例：手動格式化並直接調用 LLM ===
# print("=== 手動格式化並直接調用 LLM 示例 ===")
# try:
#     # 手動格式化提示
#     manual_formatted = prompt.format_messages(messages=messages)
#     print("手動格式化提示:")
#     for msg in manual_formatted:
#         print(
#             f"  {msg.type}: {msg.content[:100]}..."
#             if len(msg.content) > 100
#             else f"  {msg.type}: {msg.content}"
#         )

#     # 直接調用 LLM
#     direct_result = llm.invoke(manual_formatted)
#     print(f"\n直接 LLM 調用結果: {direct_result.content}")

# except Exception as e:
#     print(f"手動調用失敗: {e}")
