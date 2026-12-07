import { escapeTgHtml } from "./telegram.js";
import { getKV, setKV, deleteKV } from "./kv.js";

export const GET_VIDEO_APIS = [
    {
        // https://rapidapi.com/mahmudulhasan62894/api/facebook-video-downloader9
        name: "fb-video-downloader9", // 50 reqs/month
        method: "GET",
        endpoint: "https://facebook-video-downloader9.p.rapidapi.com/api/v1/videos/download",
        parseResponse: (data) => ({
            url: data.data?.download?.hd?.url || data.data?.download?.sd?.url || null,
            duration: data.data?.video?.duration_ms || 0,
            bitrate: 0,
        }),
    },
    {
        // https://rapidapi.com/mahmudulhasan62894/api/fdown1
        name: "fdown1", // 50 reqs/month
        method: "POST",
        endpoint: "https://fdown1.p.rapidapi.com/download",
        parseResponse: (data) => ({
            url: data.data?.download?.hd?.url || data.data?.download?.sd?.url || null,
            duration: data.data?.video?.duration_ms || 0,
            bitrate: 0,
        }),
    },
    {
        // https://rapidapi.com/nguyenmanhict-MuTUtGWD7K/api/facebook-media-api
        name: "fb-media-api", // 100 reqs/month
        method: "POST",
        endpoint: "https://facebook-media-api.p.rapidapi.com/media/html",
        extraBody: { cookie: "" },
        parseResponse: (data) => {
            if (!Array.isArray(data.medias) || data.medias.length === 0) return null;
            const videos = data.medias.filter((m) => m.type !== "audio");
            const targetList = videos.length > 0 ? videos : data.medias;
            const selected = targetList.find((m) => m.quality?.toLowerCase().includes("hd")) || targetList[0];
            return { url: selected?.url || null, duration: data.duration || 0, bitrate: selected?.bitrate || 0 };
        },
    },
    {
        // https://rapidapi.com/coder2077/api/instagram-downloader-download-instagram-videos-stories1
        name: "coder2077-fetch", // 100 reqs/month
        method: "GET",
        endpoint: "https://instagram-downloader-download-instagram-videos-stories1.p.rapidapi.com/fetch",
        parseResponse: (data) => ({
            url: data.download_url || null,
            duration: data.duration || 0,
            bitrate: 0,
        }),
    },
    {
        // https://rapidapi.com/krasnoludkolo/api/facebook-scraper3
        name: "fb-scraper3", // 100 reqs/month
        method: "GET",
        endpoint: "https://facebook-scraper3.p.rapidapi.com/post",
        urlParam: "post_url",
        parseResponse: (data) => ({
            url: data.results?.browser_video?.hd_url || data.results?.browser_video?.sd_url || null,
            duration: data.results?.length_in_second || 0,
            bitrate: 0,
        }),
    },
    {
        // https://rapidapi.com/huuhuybn/api/facebook-video-reel-downloader
        name: "fb-video-reel-dl", // 100 reqs/month
        method: "POST",
        endpoint: "https://facebook-video-reel-downloader.p.rapidapi.com/api/v1/rapid/facebook",
        parseResponse: (data) => {
            // prefer muxed H.264 progressive streams with audio
            let url = data.links?.hd || data.links?.sd || null;

            // fallback to non-muted video entries in medias[], sorted by highest resolution
            if (!url && Array.isArray(data.medias)) {
                const muxedVideos = data.medias
                    .filter((m) => m.type === "video" && !m.mute && m.url)
                    .sort((a, b) => (parseInt(b.quality, 10) || 0) - (parseInt(a.quality, 10) || 0));
                url = muxedVideos[0]?.url || null;
            }

            // convert duration string to seconds
            let duration = 0;
            if (typeof data.duration === "string" && data.duration.includes(":")) {
                const parts = data.duration.split(":").map((n) => parseInt(n, 10));
                if (parts.every((n) => !Number.isNaN(n))) {
                    duration = parts.reduce((acc, val) => acc * 60 + val, 0);
                }
            } else if (typeof data.duration === "number") {
                duration = data.duration;
            }

            // extract bitrate from query string to compute sizeBytes
            let bitrate = 0;
            if (url) {
                try {
                    const br = new URL(url).searchParams.get("bitrate");
                    if (br && !Number.isNaN(Number(br))) bitrate = Number(br);
                } catch (e) {}
            }

            return { url, duration, bitrate };
        },
    },
    {
        // https://rapidapi.com/scrapier-scrapier-default/api/facebook-videos-scraper-api
        name: "fb-videos-scraper", // 300 reqs/month
        method: "GET",
        endpoint: "https://facebook-videos-scraper-api.p.rapidapi.com/v2/facebook-videos/",
        urlParam: "urls",
        timeoutMs: 8000,
        parseResponse: (data) => {
            const video = data.data?.video;
            const formats = Array.isArray(video?.formats) ? video.formats : [];

            // prefer muxed H.264 progressive streams with audio, sorted by highest resolution
            const selected =
                formats.find((f) => f.format_id === "hd" && f.url) ||
                formats.find((f) => f.format_id === "sd" && f.url) ||
                formats.find((f) => f.url && f.ext === "mp4" && f.vcodec !== "none" && f.acodec !== "none" && !f.container?.includes("dash")) ||
                null;

            const url = selected?.url || null;
            const duration = typeof video?.duration === "number" ? video.duration : 0;

            // extract bitrate from query string or fallback to bps to compute sizeBytes
            let bitrate = 0;
            if (url) {
                try {
                    const br = new URL(url).searchParams.get("bitrate");
                    if (br && !Number.isNaN(Number(br))) bitrate = Number(br);
                } catch (e) {}
            }
            if (!bitrate && typeof selected?.tbr === "number") {
                bitrate = Math.round(selected.tbr * 1000);
            }

            return { url, duration, bitrate };
        },
    },
    {
        // https://rapidapi.com/vikas5914/api/facebook-reel-and-video-downloader
        name: "fb-reel-downloader", // 500 reqs/month
        method: "GET",
        endpoint: "https://facebook-reel-and-video-downloader.p.rapidapi.com/app/main.php",
        timeoutMs: 8000,
        parseResponse: (data) => {
            const videoItem = Array.isArray(data.media) ? data.media.find((m) => m.hd_url || m.sd_url) || data.media[0] : null;
            const url =
                videoItem?.hd_url ||
                videoItem?.sd_url ||
                videoItem?.url ||
                (data.links && typeof data.links === "object" ?
                    data.links["Download High Quality"] || data.links["Download Low Quality"] || Object.values(data.links)[0]
                :   null);
            return { url: url || null, duration: 0, bitrate: 0 };
        },
    },
    {
        // https://rapidapi.com/joshimuddin8212/api/free-facebook-downloader
        name: "free-fb-downloader", // 1000 reqs/month
        method: "POST",
        endpoint: "https://free-facebook-downloader.p.rapidapi.com/external-api/facebook-video-downloader",
        urlInQuery: true,
        parseResponse: (data) => ({
            url:
                data.links && typeof data.links === "object" ?
                    data.links["Download High Quality"] || data.links["Download Low Quality"] || Object.values(data.links)[0] || null
                :   null,
            duration: 0,
            bitrate: 0,
        }),
    },
    {
        // https://rapidapi.com/coder2077/api/all-in-one-downloader-api
        name: "aio-downloader", // 10000 reqs/month
        method: "GET",
        endpoint: "https://all-in-one-downloader-api.p.rapidapi.com/fetch",
        parseResponse: (data) => ({
            url: data.download_url || null,
            duration: data.duration || 0,
            bitrate: 0,
        }),
    },
];

// helper: decode HTML entities and JSON unicode escapes
export const decodeFbEntities = (str) => {
    if (!str) return "";
    let decoded = str
        .replace(/\\u([0-9a-fA-F]{4})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16))) // unicode escapes
        .replace(/\\n/g, "\n") // JSON newlines
        .replace(/\\"/g, '"') // quotes
        .replace(/\\\//g, "/"); // slashes

    decoded = decoded.replace(/\\\\/g, "\\"); // double escaping

    // HTML entities
    return decoded
        .replace(/&#x([0-9a-fA-F]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
        .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&amp;/g, "&");
};

// helper: normalize raw Facebook markdown before chunk splitting
const normalizeFbMarkdown = (text) => {
    if (!text) return "";

    // protect `code spans`
    const codeTokens = [];
    let cleaned = text.replace(/`([^`\n]+)`/g, (match) => {
        const idx = codeTokens.push(match) - 1;
        return `\uE000CODE${idx}\uE001`;
    });

    // strip tracking #hashtag_links
    cleaned = cleaned.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (match, label, url) => {
        const trimmedLabel = label.trim();
        const trimmedUrl = url.trim();
        if (trimmedLabel.startsWith("#") || /^https?:\/\/(?:www\.|m\.)?facebook\.com\/hashtag\//i.test(trimmedUrl)) {
            return trimmedLabel;
        }
        if (trimmedLabel === trimmedUrl) return trimmedUrl;
        return match;
    });

    // handle truncated hashtag links in og:description
    cleaned = cleaned.replace(/\[(#[^\]\s]+)\]\(https?:\/\/(?:www\.|m\.)?facebook\.com\/hashtag\/[^\s)]*$/gm, "$1");

    // normalize > blockquotes and * bullet lists
    cleaned = cleaned.replace(/^[ \t]*>[ \t]?/gm, "▎ ");
    cleaned = cleaned.replace(/^([ \t]*)\*[ \t]+/gm, "$1- ");

    // remove redundant * asterisk artifacts
    cleaned = cleaned.replace(/\*{4,}/g, "");

    // restore `code spans`
    cleaned = cleaned.replace(/\uE000CODE(\d+)\uE001/g, (_, idx) => codeTokens[Number(idx)]);

    return cleaned.trim();
};

// helper: convert normalized caption chunks to Telegram HTML
const formatCaptionToTgHtml = (chunk) => {
    if (!chunk) return "";

    const tokens = [];
    const stash = (html) => {
        const idx = tokens.push(html) - 1;
        return `\uE000TOK${idx}\uE001`;
    };

    // convert `code spans` into <code> monospace to protect
    let html = chunk.replace(/`([^`\n]+)`/g, (_, code) => stash(`<code>${escapeTgHtml(code)}</code>`));

    // convert [markdown](url) into <a> links to protect
    html = html.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_, label, url) => {
        const safeLabel = escapeTgHtml(label.trim().replace(/(^|[\s([{"'])([@#\/])(?=\S)/g, "$1$2\u2060"));
        return stash(`<a href="${escapeTgHtml(url.trim())}">${safeLabel}</a>`);
    });

    // escape @, #, / with \u2060 word joiner on plain text
    html = html.replace(/(^|[\s([{"'*~])([@#\/])(?=\S)/g, "$1$2\u2060");

    // escape raw HTML characters
    html = escapeTgHtml(html);

    // convert # headings and **bold** to <b> bold
    html = html.replace(/^[ \t]*#{1,6}[ \t]+(.+)$/gm, (_, heading) => `<b>${heading.replace(/\*\*/g, "").trim()}</b>`);
    html = html.replace(/\*\*(?!\s)(.+?)\*\*/g, (_, inner) => `<b>${inner.trim()}</b>`);

    // convert ~~strikethrough~~ to <s> strikethrough
    html = html.replace(/~~(?!\s)(.+?)~~/g, (_, inner) => `<s>${inner.trim()}</s>`);

    // restore <code> monospace and <a> links
    html = html.replace(/\uE000TOK(\d+)\uE001/g, (_, idx) => tokens[Number(idx)]);

    return html;
};

// helper: get visible length of a string
export const getVisibleLength = (htmlStr) => {
    if (!htmlStr) return 0;
    let plain = htmlStr.replace(/<[^>]*>?/gm, "");
    return plain
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'").length;
};

// helper: safe parse UTF-16 surrogate pairs
const toSafeUtf16 = (str) => {
    if (typeof str.toWellFormed === "function") return str.toWellFormed();
    return str.replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/g, "").replace(/(^|[^\uD800-\uDBFF])[\uDC00-\uDFFF]/g, "$1");
};

// helper: smart split caption into orderd chunks
export const smartSplitCaption = (text, firstLimit, nextLimit = 4000, maxChunks = 10) => {
    if (!text) return { chunks: [], isTruncated: false };

    const chunks = [];
    let remaining = text.trim();
    let isTruncated = false;

    const findBestCutIndex = (str, limit) => {
        if (str.length <= limit) return str.length;
        const minCut = Math.floor(limit * 0.55);
        const slice = str.slice(0, limit + 1);

        // 1st: check spaced newline
        const paraIdx = slice.lastIndexOf("\n\n");
        if (paraIdx >= minCut) return paraIdx;

        // 2nd: check single newline
        const lineIdx = slice.lastIndexOf("\n");
        if (lineIdx >= minCut) return lineIdx;

        // 3rd: check sentence ending punctuations followed by space
        for (let i = limit; i >= minCut; i--) {
            if (/[.!?…]/.test(str[i - 1]) && /[ \t\n]/.test(str[i])) {
                return i;
            }
        }

        // 4th: smart detecttion to avoid single chars obfuscation
        for (let i = limit; i >= minCut; i--) {
            if (str[i] === " " || str[i] === "\t") {
                const leftToken = str.slice(0, i).split(/\s+/).pop() || "";
                const rightToken = (str.slice(i + 1).match(/^\S+/) || [""])[0];
                const leftClean = leftToken.replace(/[\u200B-\u200D\u2060\uFEFF\u00AD]/g, "");
                const rightClean = rightToken.replace(/[\u200B-\u200D\u2060\uFEFF\u00AD]/g, "");

                if (leftClean.length === 1 && rightClean.length === 1) continue;
                return i;
            }
        }

        // 5th: hard split with surrogate pairs protection
        let cutPos = limit;
        if (str.charCodeAt(cutPos - 1) >= 0xd800 && str.charCodeAt(cutPos - 1) <= 0xdbff) cutPos--;
        return Math.max(1, cutPos);
    };

    while (remaining.length > 0) {
        const isFirst = chunks.length === 0;
        const currentLimit = isFirst ? firstLimit : nextLimit;

        if (chunks.length === maxChunks - 1 && remaining.length > currentLimit) {
            const cutPos = findBestCutIndex(remaining, Math.max(1, currentLimit - 3));
            chunks.push(toSafeUtf16(remaining.slice(0, cutPos).trimEnd()) + "...");
            isTruncated = true;
            break;
        }

        const cutPos = findBestCutIndex(remaining, currentLimit);
        chunks.push(toSafeUtf16(remaining.slice(0, cutPos).trimEnd()));
        remaining = remaining.slice(cutPos).trimStart();
    }

    return { chunks, isTruncated };
};

// helper: unified api request builder
const buildApiRequest = (api, videoUrl, env) => {
    const method = (api.method || "GET").toUpperCase();
    const urlObj = new URL(api.endpoint);

    const headers = {
        "x-rapidapi-key": env.RAPIDAPI_KEY,
        "x-rapidapi-host": urlObj.host,
        Accept: "application/json",
    };

    const options = { method, headers };

    if (method === "GET" || api.urlInQuery) {
        urlObj.searchParams.set(api.urlParam || "url", videoUrl);
    }

    if (method !== "GET") {
        headers["Content-Type"] = "application/json";
        const bodyPayload = api.urlInQuery ? { ...(api.extraBody || {}) } : { [api.urlParam || "url"]: videoUrl, ...(api.extraBody || {}) };
        options.body = JSON.stringify(bodyPayload);
    }

    return {
        url: urlObj.toString(),
        options,
    };
};

// helper: fetch video from api
export const fetchVideoWithFallback = async (videoUrl, env) => {
    let errorLogs = [];
    let deadApis = [];
    const totalApis = GET_VIDEO_APIS.length;
    const kv = env.telegram_bot_lucia_kv;
    const TOTAL_BUDGET_MS = 25000;
    const DEFAULT_API_TIMEOUT_MS = 5000;
    const HARD_DEAD_STATUSES = new Set([401, 403, 404, 410]);
    const MAX_CONSECUTIVE_FAILS = 3;
    const startTime = Date.now();

    const recordApiFailure = async (apiName, reason, isHardDead = false) => {
        const deadKey = `api_dead:${apiName}`;
        const failKey = `api_fail:${apiName}`;

        if (isHardDead) {
            if (kv) await setKV(kv, deadKey, reason, 0); // ttl = 0 => permanent KV entry
            deadApis.push({ name: apiName, reason });
            return;
        }

        if (!kv) return;
        const prevCount = parseInt((await getKV(kv, failKey, "text")) || "0", 10) || 0;
        const nextCount = prevCount + 1;
        if (nextCount >= MAX_CONSECUTIVE_FAILS) {
            const deadReason = `Failed ${nextCount}x (${reason})`;
            await setKV(kv, deadKey, deadReason, 0); // ttl = 0 => permanent KV entry
            await deleteKV(kv, failKey);
            deadApis.push({ name: apiName, reason: deadReason });
        } else {
            await setKV(kv, failKey, String(nextCount), 604800); // 7 days soft-fail window
        }
    };

    for (let i = 0; i < totalApis; i++) {
        const api = GET_VIDEO_APIS[i];
        const attemptNum = i + 1;

        // abort new attempts if time budget nearly exhausted
        const remainingMs = TOTAL_BUDGET_MS - (Date.now() - startTime);
        if (remainingMs < 1500) {
            errorLogs.push(`Budget Exceeded before ${api.name}`);
            break;
        }

        // skip permanently dead APIs
        const deadKey = `api_dead:${api.name}`;
        if (kv) {
            const deadReason = await getKV(kv, deadKey, "text");
            if (deadReason) {
                deadApis.push({ name: api.name, reason: deadReason });
                errorLogs.push(`Skipped Dead API (${api.name}: ${deadReason})`);
                continue;
            }
        }

        // skip exhausted quota APIs
        const quotaKey = `quota_out:${api.name}`;
        if (kv) {
            const isExhausted = await getKV(kv, quotaKey, "text");
            if (isExhausted) {
                errorLogs.push(`Skipped Quota Exceeded (${api.name})`);
                continue;
            }
        }

        try {
            const requestData = buildApiRequest(api, videoUrl, env);
            const effectiveTimeout = Math.min(api.timeoutMs || DEFAULT_API_TIMEOUT_MS, remainingMs);
            const fetchOptions = {
                ...requestData.options,
                signal: AbortSignal.timeout(effectiveTimeout),
            };
            const response = await fetch(requestData.url, fetchOptions);

            // quota check
            const limitHeader = response.headers.get("x-ratelimit-requests-limit") || response.headers.get("x-ratelimit-limit");
            const remainingHeader = response.headers.get("x-ratelimit-requests-remaining") || response.headers.get("x-ratelimit-remaining");
            let quotaInfo = {
                name: api.name,
                limit: limitHeader ? parseInt(limitHeader) : "N/A",
                remaining: remainingHeader ? parseInt(remainingHeader) : "N/A",
                used: limitHeader && remainingHeader ? parseInt(limitHeader) - parseInt(remainingHeader) : "N/A",
                attempt: attemptNum,
                total: totalApis,
            };
            if ((quotaInfo.remaining !== "N/A" && quotaInfo.remaining <= 0) || response.status === 429) {
                if (kv) await setKV(kv, quotaKey, "1", 864000); // record exhausted APIs
                errorLogs.push(`Quota Exceeded (${api.name})`);
                continue;
            }

            // error check
            if (!response.ok) {
                let errorText = await response.text();
                if (errorText.length > 500) errorText = errorText.substring(0, 500) + "...";
                errorLogs.push(`[${response.status}] ${errorText} (${api.name})`);
                await recordApiFailure(api.name, `HTTP ${response.status}`, HARD_DEAD_STATUSES.has(response.status)); // record permanently dead APIs
                continue;
            }

            // JSON decoder
            const data = await response.json();
            if (data.success === false || data.ok === false || data.error === true || data.status === "error" || data.status === "fail") {
                errorLogs.push(`API Returned Error Flag (${api.name})`);
                await recordApiFailure(api.name, "Error Flag", false); // record API soft-fail counts
                continue;
            }

            const parsed = api.parseResponse(data);
            let foundUrl = parsed?.url || null;

            // remove download indicator to avoid failing preview fetch
            let rawFoundUrl = foundUrl;
            if (foundUrl) {
                try {
                    const parsedMediaUrl = new URL(foundUrl);
                    if (parsedMediaUrl.searchParams.has("dl")) {
                        parsedMediaUrl.searchParams.delete("dl");
                        foundUrl = parsedMediaUrl.toString();
                    }
                } catch (e) {}
            }

            // determine video size
            let sizeBytes = 0;
            // approximate by duration and bitrate from response first
            let duration = parsed?.duration || 0;
            if (duration > 1000) duration = duration / 1000;
            let bitrate = parsed?.bitrate || 0;
            if (duration > 0 && bitrate > 0) sizeBytes = (duration * bitrate) / 8;

            // fallback to content length
            if (foundUrl && (sizeBytes === 0 || foundUrl !== rawFoundUrl)) {
                try {
                    const headRes = await fetch(foundUrl, { method: "HEAD", signal: AbortSignal.timeout(3000) });
                    if (headRes.ok) {
                        const contentLength = headRes.headers.get("content-length");
                        if (sizeBytes === 0 && contentLength) sizeBytes = parseInt(contentLength, 10);
                    } else if (foundUrl !== rawFoundUrl) {
                        foundUrl = rawFoundUrl;
                        const fallbackHead = await fetch(foundUrl, { method: "HEAD", signal: AbortSignal.timeout(3000) });
                        const contentLength = fallbackHead.headers.get("content-length");
                        if (sizeBytes === 0 && contentLength) sizeBytes = parseInt(contentLength, 10);
                    }
                } catch (e) {}
            }

            if (foundUrl) {
                if (kv) await deleteKV(kv, `api_fail:${api.name}`); // clear API soft-fail counts
                return { url: foundUrl, error: null, quota: quotaInfo, size: sizeBytes, deadApis };
            }
            errorLogs.push(`Unknown JSON (${api.name}): ${JSON.stringify(data).substring(0, 100)}`);
            await recordApiFailure(api.name, "Unknown JSON", false); // record API soft-fail counts
        } catch (error) {
            errorLogs.push(`Lỗi Mạng: ${error.message} (${api.name})`);
            await recordApiFailure(api.name, error.name === "TimeoutError" ? "Timeout" : "Network Error", false); // record API soft-fail counts
        }
    }

    return { url: null, error: errorLogs.join(" -> "), quota: null, deadApis };
};

// main: fetch facebook og url and media list
export const fetchFacebookOgUrl = async (inputUrl, userDisplayContext = "") => {
    const DEBUG_NETWORK = false;
    const DEBUG_MEDIA = false;
    let debugNetworkText = "";
    let debugMediaText = "";

    const fetchSettings = {
        method: "GET",
        headers: {
            "User-Agent": "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
            Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7",
        },
        redirect: "follow",
        signal: AbortSignal.timeout(6000),
    };

    try {
        // ===== initial fetch =====
        // DEBUG: print pre-fetch info
        if (DEBUG_NETWORK) debugNetworkText += `\n\n🌐 <b>[DEBUG NETWORK]</b>\n- <b>Input URL:</b> <a href="${escapeTgHtml(inputUrl)}">INPUT URL</a>`;

        const response = await fetch(inputUrl, fetchSettings);

        // ===== process & standardize original url =====
        let finalUrl = response.url;
        let html = "";
        let needsRefetch = false;

        // process response
        if (finalUrl.includes("/login/") && finalUrl.includes("next=")) {
            // DEBUG: print post-fetch info
            if (DEBUG_NETWORK) debugNetworkText += `\n- <b>Fetch response:</b> [${response.status}] | Force login (with next param)`;

            try {
                const urlObj = new URL(finalUrl);
                const nextParam = urlObj.searchParams.get("next");
                if (nextParam) {
                    finalUrl = decodeURIComponent(nextParam);
                    needsRefetch = true;

                    // DEBUG: print post-fetch info
                    if (DEBUG_NETWORK) debugNetworkText += ` | <a href="${escapeTgHtml(finalUrl)}">FETCHED URL</a>`;
                }
            } catch (e) {}
        } else {
            html = await response.text();

            // DEBUG: print post-fetch info
            if (DEBUG_NETWORK) {
                debugNetworkText += `\n- <b>Fetch response:</b> [${response.status}] | ${(html.length / 1024).toFixed(1)} KB`;
                if (finalUrl !== inputUrl) debugNetworkText += ` | <a href="${escapeTgHtml(finalUrl)}">FETCHED URL</a>`;
            }

            const ogUrlMatch =
                html.match(/<meta[^>]*property=["']og:url["'][^>]*content=["']([^"']+)["']/i) ||
                html.match(/<meta[^>]*content=["']([^"']+)["'][^>]*property=["']og:url["']/i) ||
                html.match(/<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i) ||
                html.match(/<link[^>]*href=["']([^"']+)["'][^>]*rel=["']canonical["']/i);

            if (ogUrlMatch && ogUrlMatch[1]) {
                const newUrl = ogUrlMatch[1].replace(/&amp;/g, "&");
                if (newUrl.includes("facebook.com") && newUrl !== finalUrl) {
                    finalUrl = newUrl;

                    // DEBUG: print prioritized url if found
                    if (DEBUG_NETWORK) debugNetworkText += `\n- <b>Prioritized URL (og:url/link:rel=canonical):</b> <a href="${escapeTgHtml(finalUrl)}">PRIORITIZED URL</a>`;
                }
            }
        }
        if (!finalUrl) return { text: "❌ Không tìm thấy URL hợp lệ.", url: null, mediaUrls: [] };

        // standardize url
        try {
            let parsedUrl = new URL(finalUrl);
            parsedUrl.searchParams.delete("rdid");
            parsedUrl.searchParams.delete("share_url");
            finalUrl = parsedUrl.toString();

            if (parsedUrl.pathname.includes("story.php") || parsedUrl.pathname.includes("permalink.php")) {
                const storyId = parsedUrl.searchParams.get("story_fbid");
                const pageId = parsedUrl.searchParams.get("id");
                if (storyId && pageId) {
                    finalUrl = `https://www.facebook.com/${pageId}/posts/${storyId}/`;
                    needsRefetch = true;
                }
            }
        } catch (err) {}
        if (finalUrl.includes("facebook.com/login")) return { text: "❌ Không thể lấy được URL gốc do nguồn cấp là nhóm kín.", url: null, mediaUrls: [] };

        // refecth if needed
        if (needsRefetch) {
            try {
                // DEBUG: print pre-refetch info
                if (DEBUG_NETWORK) debugNetworkText += `\n- <b>Refetch input URL:</b> <a href="${escapeTgHtml(finalUrl)}">REFETCH INPUT URL</a>`;

                const refetchResponse = await fetch(finalUrl, fetchSettings);
                if (refetchResponse.ok) {
                    html = await refetchResponse.text();

                    // DEBUG: print post-refetch info
                    if (DEBUG_NETWORK) {
                        debugNetworkText += `\n- <b>Refetch response:</b> [${refetchResponse.status}] | ${(html.length / 1024).toFixed(1)} KB`;
                        if (refetchResponse.url !== finalUrl) {
                            debugNetworkText += ` | <a href="${escapeTgHtml(refetchResponse.url)}">REFETCHED URL</a>`;
                        } else {
                            debugNetworkText += ` | REFETCHED URL = FETCHED URL`;
                        }
                        if (refetchResponse.url.includes("/login")) debugNetworkText += `\n- ⚠️ <b>CẢNH BÁO:</b> Lần 2 đã bị Facebook chặn và ép đăng nhập!`;
                    }

                    // catch og:url or link:rel=canonical
                    const reFetchOgMatch =
                        html.match(/<meta[^>]*property=["']og:url["'][^>]*content=["']([^"']+)["']/i) ||
                        html.match(/<meta[^>]*content=["']([^"']+)["'][^>]*property=["']og:url["']/i) ||
                        html.match(/<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i) ||
                        html.match(/<link[^>]*href=["']([^"']+)["'][^>]*rel=["']canonical["']/i);

                    if (reFetchOgMatch && reFetchOgMatch[1]) {
                        const newUrl = reFetchOgMatch[1].replace(/&amp;/g, "&");
                        if (newUrl.includes("facebook.com") && !newUrl.includes("story.php") && newUrl !== finalUrl) {
                            finalUrl = newUrl;

                            // DEBUG: print prioritized url if found
                            if (DEBUG_NETWORK)
                                debugNetworkText += `\n- <b>Prioritized URL (og:url/link:rel=canonical):</b> <a href="${escapeTgHtml(finalUrl)}">PRIORITIZED URL</a>`;
                        }
                    }
                }
            } catch (e) {
                // DEBUG: print error
                if (DEBUG_NETWORK) debugNetworkText += `\n- ❌ <b>Fetch Lần 2 thất bại:</b> ${escapeTgHtml(e.message)}`;
            }
        }

        // ===== fetch media =====
        const headMatch = html ? html.match(/<head[\s\S]*?<\/head>/i) : null;
        const headHtml = headMatch ? headMatch[0] : html.slice(0, 30000);
        const mediaUrls = [];
        let ogImage = null;
        if (html) {
            // take og:image as fallback image
            const ogImageMatch = headHtml.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/i);
            if (ogImageMatch && ogImageMatch[1]) {
                ogImage = decodeFbEntities(ogImageMatch[1]);
            }

            let validIds = [];

            // using smart regex first
            const attachmentRegex = /"all_subattachments"\s*:\s*\{"nodes"\s*:\s*\[([\s\S]*?)\]\}/;
            const attachMatch = html.match(attachmentRegex);
            if (attachMatch) {
                const nodeStr = attachMatch[1];
                const idRegex = /"id"\s*:\s*"(\d{14,18})"/g;
                let idMatch;
                while ((idMatch = idRegex.exec(nodeStr)) !== null) {
                    validIds.push(idMatch[1]);
                }
            }

            // using lookaside api then
            if (validIds.length === 0) {
                const lookasideRegex = /media_id=(\d{14,18})/g;
                const allIds = [];
                let match;
                while ((match = lookasideRegex.exec(html)) !== null) allIds.push(match[1]);

                if (allIds.length > 0) {
                    const baseId = allIds[0];
                    const basePrefix = baseId.substring(0, 5);
                    const baseLen = baseId.length;
                    validIds = [...new Set(allIds)].filter((id) => id.length === baseLen && id.substring(0, 5) === basePrefix); // only keep ones with same prefix
                }
            }

            const isVideoRoute = finalUrl.includes("/reel/") || finalUrl.includes("/watch/") || finalUrl.includes("/videos/");
            if (validIds.length === 0 && !isVideoRoute) {
                const idMatchInUrl = finalUrl.match(/\/(\d{14,18})(?:\/|\?|$)/);
                if (idMatchInUrl && idMatchInUrl[1]) {
                    validIds.push(idMatchInUrl[1]);
                }
            }

            validIds = [...new Set(validIds)].slice(0, 10); // remove duplication and limit at first 10 images
            // if post has multiple images
            if (validIds.length > 0) {
                const finalUrls = validIds.map((id) => `https://lookaside.fbsbx.com/lookaside/crawler/media/?media_id=${id}`); // using lookaside api
                mediaUrls.push(...finalUrls);

                // DEBUG: print media fetch info
                if (DEBUG_MEDIA) {
                    debugMediaText = `\n\n🖼 <b>[DEBUG MEDIA]</b>\n` + `- <b>Valid IDs:</b> ${validIds.length}\n` + `- <b>Image URL list (max 10):</b>\n`;

                    const chunks = [];
                    for (let i = 0; i < mediaUrls.length; i += 5) chunks.push(mediaUrls.slice(i, i + 5)); // chunks of 5
                    const rows = chunks.map((chunk, chunkIdx) => {
                        return chunk
                            .map((url, idx) => {
                                const globalIdx = chunkIdx * 5 + idx + 1;
                                return `<a href="${escapeTgHtml(url)}">IMAGE ${globalIdx}</a>`;
                            })
                            .join(" | ");
                    });
                    debugMediaText += rows.join("\n");
                }
            }
            // else, fallback to og:image
            else if (ogImage) {
                mediaUrls.push(ogImage); // fallback to og:image
            }
        }

        // ===== extract metadata =====
        let author = "Không rõ";
        let caption = "";
        let interactions = "Không rõ";
        let time = "Không rõ";

        if (html) {
            // get author: deep regex scanning
            const authorJsonMatch =
                html.match(/"video_owner":\{[^}]*?"name":"([^"]+)"/i) ||
                html.match(/"owning_profile":\{[^}]*?"name":"([^"]+)"/i) ||
                html.match(/"owner":\{[^}]*?"__isVideoOwner"[^}]*?"name":"([^"]+)"/i) ||
                html.match(/"owner":\{[^}]*?"name":"([^"]+)"[^}]*?"__isVideoOwner"/i) ||
                html.match(/"publisher":\{"@type":"[^"]+","name":"([^"]+)"/i) ||
                html.match(/"ownerName":"([^"]+)"/i) ||
                html.match(/"page":\{"__typename":"Page","id":"[^"]+","name":"([^"]+)"/i) ||
                html.match(/"node":\{"__typename":"(?:Page|User)","id":"[^"]+","name":"([^"]+)"/i) ||
                html.match(/"author":\{"__typename":"(?:Page|Group|User)","[^}]*?"name":"([^"]+)"/i) ||
                html.match(/"author":\{"__typename":"[^"]+","id":"[^"]+","name":"([^"]+)"/i) ||
                html.match(/"actors":\s*\[\s*\{[^}]*?"name":"([^"]+)"/i) ||
                html.match(/"actor":\s*\{[^}]*?"name":"([^"]+)"/i) ||
                html.match(/"name":"([^"]+)","__isActor"/i) ||
                html.match(/"name":"([^"]+)","__isProfile"/i);
            if (authorJsonMatch && authorJsonMatch[1]) author = decodeFbEntities(authorJsonMatch[1]);

            // get author: looking for title
            if (author === "Không rõ") {
                const titleMatch = headHtml.match(/<meta[^>]*property=["']og:title["'][^>]*content=["']([^"']+)["']/i);
                if (titleMatch) {
                    const fullTitle = decodeFbEntities(titleMatch[1]);
                    const parts = fullTitle.split(/[-|]/).map((p) => p.trim());

                    author =
                        parts.find((part) => {
                            const lower = part.toLowerCase();
                            return (
                                lower !== "facebook" &&
                                lower !== "watch" &&
                                lower !== "reels" &&
                                !lower.includes("lượt xem") &&
                                !lower.includes("views") &&
                                !lower.includes("cảm xúc") &&
                                !lower.includes("reactions")
                            );
                        }) || "Không rõ";
                }
            }

            // get author: looking for group name
            if (finalUrl.includes("/groups/")) {
                const groupJsonMatch =
                    html.match(/"group"\s*:\s*\{[^}]*?"name"\s*:\s*"([^"]+)"/i) ||
                    html.match(/"__typename"\s*:\s*"Group"(?:[^}]*?)"name"\s*:\s*"([^"]+)"/i) ||
                    html.match(/"group_name"\s*:\s*"([^"]+)"/i);

                if (groupJsonMatch && groupJsonMatch[1]) {
                    const groupName = decodeFbEntities(groupJsonMatch[1]);

                    if (author !== "Không rõ" && author !== groupName && !author.includes(groupName)) {
                        author = `${author} • ${groupName}`;
                    } else if (author === "Không rõ") {
                        author = groupName;
                    }
                }
            }

            // get caption: choosing the longest one
            let captionCandidates = [];
            const ogDescMatch = headHtml.match(/<meta[^>]*property=["']og:description["'][^>]*content=["']([^"']+)["']/i);
            const metaDescMatch = headHtml.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i);
            let baseCaption = "";
            if (ogDescMatch && ogDescMatch[1]) {
                baseCaption = decodeFbEntities(ogDescMatch[1]).trim();
                captionCandidates.push(baseCaption);
            } else if (metaDescMatch && metaDescMatch[1]) {
                baseCaption = decodeFbEntities(metaDescMatch[1]).trim();
                captionCandidates.push(baseCaption);
            }

            const normalizedBase = normalizeFbMarkdown(baseCaption);
            const snippet = normalizedBase
                .replace(/\.\.\.\s*$/, "")
                .substring(0, 20)
                .trim();

            // get caption: looking for title tag
            const titleTagMatch = headHtml.match(/<title>([\s\S]*?)<\/title>/i);
            if (titleTagMatch) {
                let titleText = decodeFbEntities(titleTagMatch[1]).trim();
                const lastPipeIndex = titleText.lastIndexOf(" | ");
                if (lastPipeIndex !== -1) {
                    titleText = titleText.substring(0, lastPipeIndex).trim();
                }
                if (!snippet || normalizeFbMarkdown(titleText).includes(snippet)) {
                    captionCandidates.push(titleText);
                }
            }

            // get caption: decoding message
            const messageRegex = /"message":\s*\{\s*"text":\s*"((?:[^"\\]|\\.)*)"\s*\}/gi;
            let msgMatch;
            while ((msgMatch = messageRegex.exec(html)) !== null) {
                const decodedMsg = decodeFbEntities(msgMatch[1]).trim();
                if (snippet && normalizeFbMarkdown(decodedMsg).includes(snippet)) captionCandidates.push(decodedMsg);
            }

            if (captionCandidates.length > 0) {
                caption = normalizeFbMarkdown(captionCandidates.reduce((a, b) => (a.length > b.length ? a : b), ""));
            }

            if (caption) {
                if (author && author !== "Không rõ") {
                    const authorParts = author.split(" • ");
                    for (const part of authorParts) {
                        const escapedPart = part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); // escape special characters
                        const startRegex = new RegExp(`^${escapedPart}\\s*[-|:,]?\\s*`, "i"); // remove author at the beginning
                        const endRegex = new RegExp(`\\s*[-|:,]?\\s*${escapedPart}$`, "i"); // remove author at the end
                        caption = caption.replace(startRegex, "").replace(endRegex, "").trim();
                    }
                    caption = caption.replace(/^[-|:,]\s*/, ""); // remove leading punctuation
                }
            }

            // get timestamp
            const timeMatch = html.match(/"creation_time":\s*(\d+)/i) || html.match(/"publish_time":\s*(\d+)/i);
            if (timeMatch && timeMatch[1]) {
                const date = new Date(parseInt(timeMatch[1]) * 1000);
                time = date.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
            } else {
                const datePubMatch = html.match(/"datePublished":"([^"]+)"/i);
                if (datePubMatch && datePubMatch[1]) time = new Date(datePubMatch[1]).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
            }

            // get interactions
            let interactionArr = [];
            let likes = null,
                comments = null,
                shares = null,
                views = null;

            const likeLD = html.match(/"interactionType":\s*"https?:\/\/schema\.org\/LikeAction"[^}]+?"userInteractionCount":\s*(\d+)/i);
            if (likeLD) likes = parseInt(likeLD[1]);

            const commentLD = html.match(/"interactionType":\s*"https?:\/\/schema\.org\/CommentAction"[^}]+?"userInteractionCount":\s*(\d+)/i);
            if (commentLD) comments = parseInt(commentLD[1]);

            const shareLD = html.match(/"interactionType":\s*"https?:\/\/schema\.org\/ShareAction"[^}]+?"userInteractionCount":\s*(\d+)/i);
            if (shareLD) shares = parseInt(shareLD[1]);

            if (likes === null) {
                const reactionMatch = html.match(/"reaction_count":\s*\{\s*"count":\s*(\d+)/i) || html.match(/"like_count":\s*\{\s*"count":\s*(\d+)/i);
                if (reactionMatch) likes = parseInt(reactionMatch[1]);
            }
            if (comments === null) {
                const commentMatch =
                    html.match(/"comments":\s*\{\s*"total_count":\s*(\d+)/i) ||
                    html.match(/"comment_count":\s*\{\s*"total_count":\s*(\d+)/i) ||
                    html.match(/"total_comment_count":\s*(\d+)/i);
                if (commentMatch) comments = parseInt(commentMatch[1]);
            }
            if (shares === null) {
                const shareMatch = html.match(/"share_count":\s*\{\s*"count":\s*(\d+)/i);
                if (shareMatch) shares = parseInt(shareMatch[1]);
            }
            if (views === null) {
                const viewMatch = html.match(/"play_count":\s*(\d+)/i) || html.match(/"video_view_count":\s*(\d+)/i);
                if (viewMatch) views = parseInt(viewMatch[1]);
            }

            if (views !== null) interactionArr.push(`${views.toLocaleString("vi-VN")} 👁️`);
            if (likes !== null) interactionArr.push(`${likes.toLocaleString("vi-VN")} ✋`);
            if (comments !== null) interactionArr.push(`${comments.toLocaleString("vi-VN")} 💬`);
            if (shares !== null) interactionArr.push(`${shares.toLocaleString("vi-VN")} ↪️`);
            if (interactionArr.length > 0) interactions = interactionArr.join(" • ");
        }

        // ===== render results =====
        const prefix = userDisplayContext ? `${userDisplayContext}\n` : "";
        const authorText = `${prefix}👤 <b>Nguồn:</b> <a href="${escapeTgHtml(finalUrl)}">${escapeTgHtml(author)}</a>\n`;
        const timestampText = time !== "Không rõ" ? `🕒 <b>Thời gian:</b> ${escapeTgHtml(time)}\n` : "";
        const interactionsText = interactions !== "Không rõ" ? `❤️ <b>Tương tác:</b> ${escapeTgHtml(interactions)}\n` : "";
        const captionText = "📝 <b>Nội dung:</b>";
        const truncationMsg = "\n\n<b>[Nội dung bị thu gọn do giới hạn của Telegram]</b>";

        // accumulate debug text
        let debugTextTotal = "";
        if (DEBUG_NETWORK && debugNetworkText) debugTextTotal += debugNetworkText;
        if (DEBUG_MEDIA && debugMediaText) debugTextTotal += debugMediaText;

        let resultText = `${authorText}${timestampText}${interactionsText}`;
        const followUpTexts = [];
        if (caption) {
            // identify post type
            const isReel = finalUrl.includes("/reel/") || finalUrl.includes("/watch/") || finalUrl.includes("/videos/");
            const willSendAsMedia = (isReel && ogImage) || (!isReel && mediaUrls.length > 1);

            // calculate and determine available space
            const telegramMaxLimit = willSendAsMedia ? 1024 : 4096; // text = 4096, media = 1024
            const FOLLOWUP_CHAR_LIMIT = 4000; // spare space for miscellaneous sections
            const MAX_CHUNKS = 10; // telegram rate limit = 20 messages/minutes
            const reservedQuotaTextLength = isReel ? 50 : 0;
            const reservedErrorTextLength = isReel ? 250 : 0;

            const visibleResultTextLength = getVisibleLength(resultText);
            const visibleDebugTextLength = getVisibleLength(debugTextTotal);
            const visibleCaptionTextLength = getVisibleLength(captionText);
            const visibleTruncationMsgLength = getVisibleLength(truncationMsg);

            const otherTextLength = visibleResultTextLength + visibleDebugTextLength + visibleCaptionTextLength + 15 + reservedQuotaTextLength + reservedErrorTextLength;
            const availableSpace = telegramMaxLimit - otherTextLength;
            const maxLength = Math.max(0, availableSpace);

            if (maxLength < 100) {
                const { chunks, isTruncated } = smartSplitCaption(caption, FOLLOWUP_CHAR_LIMIT, FOLLOWUP_CHAR_LIMIT, MAX_CHUNKS);
                chunks.forEach((chunk, idx) => {
                    const partLabel = chunks.length > 1 ? ` (${idx + 1}/${chunks.length})` : "";
                    let msg = `📝 <b>Nội dung${partLabel}:</b>\n<i>${formatCaptionToTgHtml(chunk)}</i>`;
                    if (isTruncated && idx === chunks.length - 1) msg += truncationMsg;
                    followUpTexts.push(msg);
                });
            } else {
                const { chunks, isTruncated } = smartSplitCaption(caption, maxLength, FOLLOWUP_CHAR_LIMIT, MAX_CHUNKS);
                const totalParts = chunks.length;

                if (totalParts === 1) {
                    resultText += `${captionText}\n<i>${formatCaptionToTgHtml(chunks[0])}</i>`;
                    if (isTruncated) resultText += truncationMsg;
                } else {
                    resultText += `📝 <b>Nội dung (1/${totalParts}):</b>\n<i>${formatCaptionToTgHtml(chunks[0])}</i>`;
                    for (let i = 1; i < totalParts; i++) {
                        let partMsg = `📝 <b>Nội dung (${i + 1}/${totalParts}):</b>\n<i>${formatCaptionToTgHtml(chunks[i])}</i>`;
                        if (isTruncated && i === totalParts - 1) partMsg += truncationMsg;
                        followUpTexts.push(partMsg);
                    }
                }
            }
        }

        // add debug text
        resultText += debugTextTotal;

        return { text: resultText, followUpTexts, url: finalUrl, mediaUrls: mediaUrls, ogImage: ogImage };
    } catch (error) {
        return { text: `❌ Lỗi kết nối: ${error.message}`, url: null, mediaUrls: [] };
    }
};
