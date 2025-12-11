/**
 * User Configuration Interface (Template)
 * This is a base structure. Extend this interface in your project to add specific settings.
 */
export interface IUserConfig {
    userId: string;

    // Privacy Settings (Example: Profile visibility, Data sharing)
    privacy: {
        isPublicProfile: boolean;
        showOnlineStatus: boolean;
        [key: string]: any;
    };

    // Notification Settings (Example: Email digests, realtime alerts)
    notifications: {
        email: boolean;
        push: boolean;
        marketingEmails: boolean;
        [key: string]: any;
    };

    createdAt?: string;
    updatedAt?: string;
}
