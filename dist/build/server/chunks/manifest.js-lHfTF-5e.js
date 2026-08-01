const manifest = (() => {
function __memo(fn) {
	let value;
	return () => value ??= (value = fn());
}

return {
	appDir: "_app",
	appPath: "_app",
	assets: new Set([]),
	mimeTypes: {},
	_: {
		client: {start:"_app/immutable/entry/start.BX3nzmCp.js",app:"_app/immutable/entry/app.BnNV4ugu.js",imports:["_app/immutable/entry/start.BX3nzmCp.js","_app/immutable/chunks/CCwbtPwQ.js","_app/immutable/chunks/B_fwilB7.js","_app/immutable/entry/app.BnNV4ugu.js","_app/immutable/chunks/B_fwilB7.js","_app/immutable/chunks/HclGiUj8.js","_app/immutable/chunks/xihTtKlq.js"],stylesheets:[],fonts:[],uses_env_dynamic_public:false},
		nodes: [
			__memo(() => import('./0-D75SzgH5.js')),
			__memo(() => import('./1-BtUI4ZfL.js')),
			__memo(() => import('./2-CwyvcZ7U.js'))
		],
		remotes: {
			
		},
		routes: [
			{
				id: "/",
				pattern: /^\/$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 2 },
				endpoint: null
			},
			{
				id: "/api/chat",
				pattern: /^\/api\/chat\/?$/,
				params: [],
				page: null,
				endpoint: __memo(() => import('./_server.ts-C-MJ2v8G.js'))
			},
			{
				id: "/api/conversations",
				pattern: /^\/api\/conversations\/?$/,
				params: [],
				page: null,
				endpoint: __memo(() => import('./_server.ts-Du92UsIe.js'))
			},
			{
				id: "/api/conversations/[id]",
				pattern: /^\/api\/conversations\/([^/]+?)\/?$/,
				params: [{"name":"id","optional":false,"rest":false,"chained":false}],
				page: null,
				endpoint: __memo(() => import('./_server.ts-BZ4fnH8i.js'))
			},
			{
				id: "/api/images",
				pattern: /^\/api\/images\/?$/,
				params: [],
				page: null,
				endpoint: __memo(() => import('./_server.ts-Csa3PiFj.js'))
			},
			{
				id: "/api/media/[...path]",
				pattern: /^\/api\/media(?:\/([^]*))?\/?$/,
				params: [{"name":"path","optional":false,"rest":true,"chained":true}],
				page: null,
				endpoint: __memo(() => import('./_server.ts-ClnaH9_K.js'))
			},
			{
				id: "/api/messages/[id]",
				pattern: /^\/api\/messages\/([^/]+?)\/?$/,
				params: [{"name":"id","optional":false,"rest":false,"chained":false}],
				page: null,
				endpoint: __memo(() => import('./_server.ts-BX6BthMC.js'))
			},
			{
				id: "/api/messages/[id]/regenerate",
				pattern: /^\/api\/messages\/([^/]+?)\/regenerate\/?$/,
				params: [{"name":"id","optional":false,"rest":false,"chained":false}],
				page: null,
				endpoint: __memo(() => import('./_server.ts-CTVv4l1S.js'))
			},
			{
				id: "/api/models",
				pattern: /^\/api\/models\/?$/,
				params: [],
				page: null,
				endpoint: __memo(() => import('./_server.ts-D0Td0rlg.js'))
			},
			{
				id: "/api/uploads",
				pattern: /^\/api\/uploads\/?$/,
				params: [],
				page: null,
				endpoint: __memo(() => import('./_server.ts-hr1zwDUC.js'))
			},
			{
				id: "/api/videos",
				pattern: /^\/api\/videos\/?$/,
				params: [],
				page: null,
				endpoint: __memo(() => import('./_server.ts-BkKSlAOA.js'))
			},
			{
				id: "/api/videos/[jobId]",
				pattern: /^\/api\/videos\/([^/]+?)\/?$/,
				params: [{"name":"jobId","optional":false,"rest":false,"chained":false}],
				page: null,
				endpoint: __memo(() => import('./_server.ts-DEjiUHBS.js'))
			}
		],
		prerendered_routes: new Set([]),
		matchers: async () => {
			
			return {  };
		},
		server_assets: {}
	}
}
})();

export { manifest as m };
//# sourceMappingURL=manifest.js-lHfTF-5e.js.map
