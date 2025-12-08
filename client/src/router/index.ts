import { createRouter, createWebHistory } from "vue-router";
import { useAuthStore } from "@/stores/authStore";
import AnalysisPage from "@/views/AnalysisPage.vue";
import AnalysisDetailPage from "@/views/AnalysisDetailPage.vue";
import HistoryPage from "@/views/HistoryPage.vue";
import SettingsPage from "@/views/SettingsPage.vue";
import LoginPage from "@/views/LoginPage.vue";
import RegisterPage from "@/views/RegisterPage.vue";
import ForgotPasswordPage from "@/views/ForgotPasswordPage.vue";
import ResetPasswordPage from "@/views/ResetPasswordPage.vue";
import VerifyEmailPage from "@/views/VerifyEmailPage.vue";
import ProfilePage from "@/views/ProfilePage.vue";
import StockManagementPage from "@/views/admin/StockManagementPage.vue";

const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    routes: [
        {
            path: "/",
            redirect: "/analysis",
        },
        {
            path: "/analysis",
            name: "analysis",
            component: AnalysisPage,
            meta: { requiresAuth: true },
        },
        {
            path: "/analysis/:requestId",
            name: "analysis-detail",
            component: AnalysisDetailPage,
            props: true,
            meta: { requiresAuth: true },
        },
        {
            path: "/history",
            name: "history",
            component: HistoryPage,
            meta: { requiresAuth: true },
        },
        {
            path: "/settings",
            name: "settings",
            component: SettingsPage,
            meta: { requiresAuth: true },
        },
        {
            path: "/profile",
            name: "profile",
            component: ProfilePage,
            meta: { requiresAuth: true },
        },
        {
            path: "/admin/stocks",
            name: "admin-stocks",
            component: StockManagementPage,
            meta: { requiresAuth: true }, // Should check for admin role ideally
        },
        {
            path: "/login",
            name: "login",
            component: LoginPage,
            meta: { guestOnly: true },
        },
        {
            path: "/register",
            name: "register",
            component: RegisterPage,
            meta: { guestOnly: true },
        },
        {
            path: "/forgot-password",
            name: "forgot-password",
            component: ForgotPasswordPage,
            meta: { guestOnly: true },
        },
        {
            path: "/reset-password/:token",
            name: "reset-password",
            component: ResetPasswordPage,
            meta: { guestOnly: true },
        },
        {
            path: "/auth/verify-email/:token",
            name: "verify-email",
            component: VerifyEmailPage,
        },
    ],
});

router.beforeEach(async (to, from, next) => {
    const authStore = useAuthStore();

    // Wait for auth init if needed (though store state should be reactive)
    // If we wanted to ensure user is fetched:
    // if (authStore.token && !authStore.user) await authStore.fetchCurrentUser()

    if (to.meta.requiresAuth && !authStore.isAuthenticated) {
        next("/login");
    } else if (to.meta.guestOnly && authStore.isAuthenticated) {
        next("/analysis");
    } else {
        next();
    }
});

export default router;
