import os
from dotenv import load_dotenv
from langchain_google_genai import GoogleGenerativeAIEmbeddings

# 加載環境變數
load_dotenv()


def test_google_embeddings_direct():
    """直接測試 Google Generative AI Embeddings API"""

    # 確保環境變數設置
    api_key = os.getenv("GOOGLE_API_KEY")
    if not api_key:
        print("錯誤：請設置 GOOGLE_API_KEY 環境變數")
        return

    try:
        # 初始化 Google embeddings
        print("初始化 GoogleGenerativeAIEmbeddings...")
        embeddings = GoogleGenerativeAIEmbeddings(
            model="models/embedding-001",
            google_api_key=api_key,
        )
        print("初始化成功！")

        # 測試短文本
        short_text = "高通脹率，利率上升"
        print(f"\n測試短文本: '{short_text}'")
        embedding1 = embeddings.embed_query(short_text)
        print(f"Embedding 長度: {len(embedding1)}")
        print(f"前5個值: {embedding1[:5]}")

        # 測試另一個文本
        another_text = "科技股波動大，賣壓增加"
        print(f"\n測試另一個文本: '{another_text}'")
        embedding2 = embeddings.embed_query(another_text)
        print(f"Embedding 長度: {len(embedding2)}")
        print(f"前5個值: {embedding2[:5]}")

        # 計算相似度（餘弦相似度）
        import numpy as np

        dot_product = np.dot(embedding1, embedding2)
        norm1 = np.linalg.norm(embedding1)
        norm2 = np.linalg.norm(embedding2)
        similarity = dot_product / (norm1 * norm2)
        print(f"\n兩個文本的相似度: {similarity:.4f}")

        # 測試長文本（截斷版本）
        long_text = """
        市場在科技行業顯示增加的波動性，機構投資者減少頭寸，
        利率上升影響成長股估值。這個情況類似於過去的高通脹環境，
        其中科技股面臨賣壓，而防禦性股票表現較好。
        """[
            :2000
        ]  # 限制長度

        print(f"\n測試長文本 (長度: {len(long_text)} 字符)")
        embedding3 = embeddings.embed_query(long_text)
        print(f"Embedding 長度: {len(embedding3)}")
        print("長文本測試成功！")

        print("\n✅ Google Embeddings API 測試全部通過！")

    except Exception as e:
        print(f"❌ 測試失敗: {str(e)}")
        import traceback

        traceback.print_exc()


if __name__ == "__main__":
    test_google_embeddings_direct()
