export function normalizeMarkdown(content: string): string {
    return content
        .replace(/\*\*([^*]+)\*\*/g, (match, text) => {
            if (!match.endsWith(" ") && !/[.!?;:，。！？；：]/.test(match.slice(-1))) {
                return `**${text}** `;
            }
            return match;
        })
        .replace(/(?<!\n)\n(?!\n)/g, "\n\n")
        .replace(/<strong>(.*?)<\/strong>/gi, "**$1**")
        .replace(/<b>(.*?)<\/b>/gi, "**$1**");
}
