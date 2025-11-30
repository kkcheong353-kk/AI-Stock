// Google Integration Entry Point
// Registers Google News functions with the vendor routing system

import { registerVendor } from "../common/interface";
import { getNews, getGlobalNews } from "./google_news";

console.log("📰 Registering Google vendor...");

// Register Google News functions
registerVendor("google", "get_news", getNews);
registerVendor("google", "get_global_news", getGlobalNews);

console.log("✅ Google vendor registered successfully");

// Export for direct use if needed
export { getNews, getGlobalNews };
