import { expect, test } from "@playwright/test";
import { browsePath } from "./helpers/browse-path";

const pages = ["", "/products", "/products/apple-juice", "categories/accessories", "/cart"];

test.use({ viewport: { width: 412, height: 915 } });

for (const suffix of pages) {
	test(`${suffix || "/"} fires DOMContentLoaded within 3 s on a throttled phone`, async ({ page }) => {
		const cdp = await page.context().newCDPSession(page);
		await cdp.send("Network.enable");
		await cdp.send("Network.emulateNetworkConditions", {
			offline: false,
			latency: 150,
			downloadThroughput: (1.6 * 1024 * 1024) / 8,
			uploadThroughput: (750 * 1024) / 8,
		});
		await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });

		await page.goto(`${browsePath}${suffix}`, { waitUntil: "load", timeout: 10_000 });

		const domContentLoaded = await page.evaluate(
			() =>
				(performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming)
					.domContentLoadedEventEnd,
		);
		expect(domContentLoaded).toBeLessThan(3_000);
	});
}
