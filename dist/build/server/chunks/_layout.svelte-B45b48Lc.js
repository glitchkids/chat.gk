import { h as head, b as escape_html, c as attr, d as html } from './index.js-ke3cHJav.js';

//#region src/lib/image-lightbox.svelte.ts
var ImageLightboxState = class {
	image = null;
	open(src, filename) {
		this.image = {
			src,
			filename: filename || "image"
		};
	}
	close() {
		this.image = null;
	}
};
var imageLightbox = new ImageLightboxState();

//#region src/lib/assets/favicon.svg
var favicon_default = "data:image/svg+xml,%3csvg%20xmlns='http://www.w3.org/2000/svg'%20width='107'%20height='128'%20viewBox='0%200%20107%20128'%3e%3ctitle%3esvelte-logo%3c/title%3e%3cpath%20d='M94.157%2022.819c-10.4-14.885-30.94-19.297-45.792-9.835L22.282%2029.608A29.92%2029.92%200%200%200%208.764%2049.65a31.5%2031.5%200%200%200%203.108%2020.231%2030%2030%200%200%200-4.477%2011.183%2031.9%2031.9%200%200%200%205.448%2024.116c10.402%2014.887%2030.942%2019.297%2045.791%209.835l26.083-16.624A29.92%2029.92%200%200%200%2098.235%2078.35a31.53%2031.53%200%200%200-3.105-20.232%2030%2030%200%200%200%204.474-11.182%2031.88%2031.88%200%200%200-5.447-24.116'%20style='fill:%23ff3e00'/%3e%3cpath%20d='M45.817%20106.582a20.72%2020.72%200%200%201-22.237-8.243%2019.17%2019.17%200%200%201-3.277-14.503%2018%2018%200%200%201%20.624-2.435l.49-1.498%201.337.981a33.6%2033.6%200%200%200%2010.203%205.098l.97.294-.09.968a5.85%205.85%200%200%200%201.052%203.878%206.24%206.24%200%200%200%206.695%202.485%205.8%205.8%200%200%200%201.603-.704L69.27%2076.28a5.43%205.43%200%200%200%202.45-3.631%205.8%205.8%200%200%200-.987-4.371%206.24%206.24%200%200%200-6.698-2.487%205.7%205.7%200%200%200-1.6.704l-9.953%206.345a19%2019%200%200%201-5.296%202.326%2020.72%2020.72%200%200%201-22.237-8.243%2019.17%2019.17%200%200%201-3.277-14.502%2017.99%2017.99%200%200%201%208.13-12.052l26.081-16.623a19%2019%200%200%201%205.3-2.329%2020.72%2020.72%200%200%201%2022.237%208.243%2019.17%2019.17%200%200%201%203.277%2014.503%2018%2018%200%200%201-.624%202.435l-.49%201.498-1.337-.98a33.6%2033.6%200%200%200-10.203-5.1l-.97-.294.09-.968a5.86%205.86%200%200%200-1.052-3.878%206.24%206.24%200%200%200-6.696-2.485%205.8%205.8%200%200%200-1.602.704L37.73%2051.72a5.42%205.42%200%200%200-2.449%203.63%205.79%205.79%200%200%200%20.986%204.372%206.24%206.24%200%200%200%206.698%202.486%205.8%205.8%200%200%200%201.602-.704l9.952-6.342a19%2019%200%200%201%205.295-2.328%2020.72%2020.72%200%200%201%2022.237%208.242%2019.17%2019.17%200%200%201%203.277%2014.503%2018%2018%200%200%201-8.13%2012.053l-26.081%2016.622a19%2019%200%200%201-5.3%202.328'%20style='fill:%23fff'/%3e%3c/svg%3e";
//#endregion
//#region src/lib/components/ImageLightbox.svelte
function ImageLightbox($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let downloading = false;
		$$renderer.push(`<dialog class="lightbox svelte-1pt6g9k" aria-labelledby="lightbox-title">`);
		if (imageLightbox.image) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<div class="stage svelte-1pt6g9k" role="document"><header class="toolbar svelte-1pt6g9k"><div class="meta svelte-1pt6g9k"><p id="lightbox-title" class="filename svelte-1pt6g9k">${escape_html(imageLightbox.image.filename)}</p> <p class="eyebrow svelte-1pt6g9k">Aperçu plein écran</p></div> <div class="actions svelte-1pt6g9k"><button type="button" class="btn-text"${attr("disabled", downloading, true)}${attr("aria-busy", downloading)}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.5v7M5.5 7 8 9.5 10.5 7" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" fill="none"></path><path d="M3.5 11.5v1a1 1 0 0 0 1 1h7a1 1 0 0 0 1-1v-1" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" fill="none"></path></svg> <span>${escape_html("Télécharger")}</span></button> <button type="button" class="btn-icon" aria-label="Fermer"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"></path></svg></button></div></header> `);
			$$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> <figure class="frame svelte-1pt6g9k"><img${attr("src", imageLightbox.image.src)}${attr("alt", imageLightbox.image.filename)} class="svelte-1pt6g9k"/></figure></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></dialog>`);
	});
}
//#endregion
//#region src/routes/+layout.svelte
function _layout($$renderer, $$props) {
	let { children } = $$props;
	head("12qhfyh", $$renderer, ($$renderer) => {
		$$renderer.title(($$renderer) => {
			$$renderer.push(`<title>chat.gk</title>`);
		});
		$$renderer.push(`<link rel="icon"${attr("href", favicon_default)}/> ${html(`<script>try{var t=localStorage.getItem('chat-gk-theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}<\/script>`)}`);
	});
	children($$renderer);
	$$renderer.push(`<!----> `);
	ImageLightbox($$renderer);
	$$renderer.push(`<!---->`);
}

export { _layout as default };
//# sourceMappingURL=_layout.svelte-B45b48Lc.js.map
