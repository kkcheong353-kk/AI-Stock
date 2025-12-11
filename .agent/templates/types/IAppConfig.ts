/**
 * App Configuration Interface (Template)
 * Global system settings managed by Admin.
 *
 * This is a base structure. Extend this interface to add:
 * - Feature Flags
 * - API Keys
 * - Business Parameters
 */
export interface IAppConfig {
    // System Level Settings (Minimal Base)
    system: {
        maintenanceMode: boolean;
        minClientVersion: string;
        announcement?: string;
    };

    // Allow dynamic extension for project-specific configs
    [key: string]: any;

    updatedAt?: string;
}
