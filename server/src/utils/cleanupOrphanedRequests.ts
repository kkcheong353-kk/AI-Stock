import { AnalysisRequest } from "@/models/AnalysisRequest";

/**
 * Clean up orphaned analysis requests on server startup
 * Marks all "processing" requests as "failed" with an error message
 */
export async function cleanupOrphanedRequests(): Promise<void> {
    try {
        console.log("🧹 Checking for orphaned analysis requests...");

        // Find all requests that are still in "processing" state
        const orphanedRequests = await AnalysisRequest.find({
            status: "processing",
        });

        if (orphanedRequests.length === 0) {
            console.log("✅ No orphaned requests found");
            return;
        }

        console.log(`⚠️ Found ${orphanedRequests.length} orphaned request(s), marking as failed...`);

        // Update all orphaned requests
        const result = await AnalysisRequest.updateMany(
            { status: "processing" },
            {
                $set: {
                    status: "failed",
                    error: "Server restarted while request was processing. Please retry your analysis.",
                    updatedAt: new Date(),
                },
            }
        );

        console.log(`✅ Cleaned up ${result.modifiedCount} orphaned request(s)`);
    } catch (error) {
        console.error("❌ Failed to cleanup orphaned requests:", error);
        // Don't throw - this is a cleanup operation and shouldn't prevent server startup
    }
}
