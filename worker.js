var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function __require() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// (disabled):crypto
var require_crypto = __commonJS({
  "(disabled):crypto"() {
  }
});

// node_modules/hono/dist/request/constants.js
var GET_MATCH_RESULT = /* @__PURE__ */ Symbol();

// node_modules/hono/dist/utils/buffer.js
var bufferToFormData = (arrayBuffer, contentType) => {
  return new Response(arrayBuffer, { headers: { "Content-Type": contentType.replace(/^[^;]+/, (mediaType) => mediaType.toLowerCase()) } }).formData();
};

// node_modules/hono/dist/utils/body.js
var MAX_NESTED_OBJECTS = 1e4;
var isRawRequest = (request) => "headers" in request;
var parseBody = async (request, options = /* @__PURE__ */ Object.create(null)) => {
  const { all = false, dot = false } = options;
  const mediaType = (isRawRequest(request) ? request.headers : request.raw.headers).get("Content-Type")?.split(";")[0].trim().toLowerCase();
  if (mediaType === "multipart/form-data" || mediaType === "application/x-www-form-urlencoded") return parseFormData(request, {
    all,
    dot
  });
  return {};
};
async function parseFormData(request, options) {
  if (!isRawRequest(request) && request.bodyCache.formData) return convertFormDataToBodyData(await request.bodyCache.formData, options);
  const headers = isRawRequest(request) ? request.headers : request.raw.headers;
  const arrayBuffer = await request.arrayBuffer();
  const formDataPromise = bufferToFormData(arrayBuffer, headers.get("Content-Type") || "");
  if (!isRawRequest(request)) request.bodyCache.formData = formDataPromise;
  const formData = await formDataPromise;
  if (formData) return convertFormDataToBodyData(formData, options);
  return {};
}
function convertFormDataToBodyData(formData, options) {
  const form = /* @__PURE__ */ Object.create(null);
  const nestingState = { count: 0 };
  formData.forEach((value, key) => {
    if (!(options.all || key.endsWith("[]"))) form[key] = value;
    else handleParsingAllValues(form, key, value);
  });
  if (options.dot) Object.entries(form).forEach(([key, value]) => {
    if (key.includes(".")) {
      handleParsingNestedValues(form, key, value, nestingState);
      delete form[key];
    }
  });
  return form;
}
var handleParsingAllValues = (form, key, value) => {
  if (form[key] !== void 0) {
    if (Array.isArray(form[key])) form[key].push(value);
    else form[key] = [form[key], value];
  } else if (!key.endsWith("[]")) form[key] = value;
  else form[key] = [value];
};
var handleParsingNestedValues = (form, key, value, state) => {
  if (/(?:^|\.)__proto__\./.test(key)) return;
  let nestedForm = form;
  const keys = key.split(".", 34);
  if (keys.length > 33) throwNestingLimitExceeded();
  keys.forEach((key2, index) => {
    if (index === keys.length - 1) nestedForm[key2] = value;
    else {
      if (!nestedForm[key2] || typeof nestedForm[key2] !== "object" || Array.isArray(nestedForm[key2]) || nestedForm[key2] instanceof File) {
        if (state.count++ >= MAX_NESTED_OBJECTS) throwNestingLimitExceeded();
        nestedForm[key2] = /* @__PURE__ */ Object.create(null);
      }
      nestedForm = nestedForm[key2];
    }
  });
};
var throwNestingLimitExceeded = () => {
  throw new Error("Nesting limit exceeded");
};

// node_modules/hono/dist/utils/url.js
var splitPath = (path) => {
  const paths = path.split("/");
  if (paths[0] === "") paths.shift();
  return paths;
};
var splitRoutingPath = (routePath) => {
  const { groups, path } = extractGroupsFromPath(routePath);
  const paths = splitPath(path);
  return replaceGroupMarks(paths, groups);
};
var extractGroupsFromPath = (path) => {
  const groups = [];
  path = path.replace(/\{[^}]+\}/g, (match2, index) => {
    const mark = `@${index}`;
    groups.push([mark, match2]);
    return mark;
  });
  return {
    groups,
    path
  };
};
var replaceGroupMarks = (paths, groups) => {
  for (let i = groups.length - 1; i >= 0; i--) {
    const [mark] = groups[i];
    for (let j = paths.length - 1; j >= 0; j--) if (paths[j].includes(mark)) {
      paths[j] = paths[j].replace(mark, groups[i][1]);
      break;
    }
  }
  return paths;
};
var patternCache = {};
var getPattern = (label, next) => {
  if (label === "*") return "*";
  const match2 = label.match(/^\:([^\{\}]+)(?:\{(.+)\})?$/);
  if (match2) {
    const cacheKey = `${label}#${next}`;
    if (!patternCache[cacheKey]) {
      if (match2[2]) patternCache[cacheKey] = next && next[0] !== ":" && next[0] !== "*" ? [
        cacheKey,
        match2[1],
        new RegExp(`^${match2[2]}(?=/${next})`)
      ] : [
        label,
        match2[1],
        new RegExp(`^${match2[2]}$`)
      ];
      else patternCache[cacheKey] = [
        label,
        match2[1],
        true
      ];
    }
    return patternCache[cacheKey];
  }
  return null;
};
var tryDecode = (str, decoder) => {
  try {
    return decoder(str);
  } catch {
    return str.replace(/(?:%[0-9A-Fa-f]{2})+/g, (match2) => {
      try {
        return decoder(match2);
      } catch {
        return match2;
      }
    });
  }
};
var tryDecodeURI = (str) => tryDecode(str, decodeURI);
var getPath = (request) => {
  const url = request.url;
  const start = url.indexOf("/", url.indexOf(":") + 4);
  let i = start;
  for (; i < url.length; i++) {
    const charCode = url.charCodeAt(i);
    if (charCode === 37) {
      const queryIndex = url.indexOf("?", i);
      const hashIndex = url.indexOf("#", i);
      const end = queryIndex === -1 ? hashIndex === -1 ? void 0 : hashIndex : hashIndex === -1 ? queryIndex : Math.min(queryIndex, hashIndex);
      const path = url.slice(start, end);
      return tryDecodeURI(path.includes("%25") ? path.replace(/%25/g, "%2525") : path);
    } else if (charCode === 63 || charCode === 35) break;
  }
  return url.slice(start, i);
};
var getPathNoStrict = (request) => {
  const result = getPath(request);
  return result.length > 1 && result.at(-1) === "/" ? result.slice(0, -1) : result;
};
var mergePath = (base, sub, ...rest) => {
  if (rest.length) sub = mergePath(sub, ...rest);
  return `${base?.[0] === "/" ? "" : "/"}${base}${sub === "/" ? "" : `${base?.at(-1) === "/" ? "" : "/"}${sub?.[0] === "/" ? sub.slice(1) : sub}`}`;
};
var checkOptionalParameter = (path) => {
  if (path.charCodeAt(path.length - 1) !== 63 || !path.includes(":")) return null;
  const segments = path.split("/");
  const results = [];
  let basePath = "";
  segments.forEach((segment) => {
    if (segment !== "" && !/\:/.test(segment)) basePath += "/" + segment;
    else if (/\:/.test(segment)) {
      if (segment.charCodeAt(segment.length - 1) === 63) {
        if (results.length === 0 && basePath === "") results.push("/");
        else results.push(basePath);
        const optionalSegment = segment.slice(0, -1);
        basePath += "/" + optionalSegment;
        results.push(basePath);
      } else basePath += "/" + segment;
    }
  });
  return results.filter((v, i, a) => a.indexOf(v) === i);
};
var tryDecodeURIComponent = (str) => str.indexOf("%") !== -1 ? tryDecode(str, decodeURIComponent_) : str;
var _decodeURI = (value) => {
  if (value.indexOf("+") !== -1) value = value.replace(/\+/g, " ");
  return tryDecodeURIComponent(value);
};
var _getQueryParam = (url, key, multiple) => {
  const hashIndex = url.indexOf("#", 8);
  if (hashIndex !== -1) url = url.slice(0, hashIndex);
  let encoded;
  if (!multiple && key && key.indexOf("%") === -1 && key.indexOf("+") === -1) {
    let keyIndex2 = url.indexOf("?", 8);
    if (keyIndex2 === -1) return;
    if (!url.startsWith(key, keyIndex2 + 1)) keyIndex2 = url.indexOf(`&${key}`, keyIndex2 + 1);
    while (keyIndex2 !== -1) {
      const trailingKeyCode = url.charCodeAt(keyIndex2 + key.length + 1);
      if (trailingKeyCode === 61) {
        const valueIndex = keyIndex2 + key.length + 2;
        const endIndex = url.indexOf("&", valueIndex);
        return _decodeURI(url.slice(valueIndex, endIndex === -1 ? void 0 : endIndex));
      } else if (trailingKeyCode == 38 || isNaN(trailingKeyCode)) return "";
      keyIndex2 = url.indexOf(`&${key}`, keyIndex2 + 1);
    }
    encoded = /[%+]/.test(url);
    if (!encoded) return;
  }
  const results = /* @__PURE__ */ Object.create(null);
  encoded ??= /[%+]/.test(url);
  let keyIndex = url.indexOf("?", 8);
  while (keyIndex !== -1) {
    const nextKeyIndex = url.indexOf("&", keyIndex + 1);
    let valueIndex = url.indexOf("=", keyIndex);
    if (valueIndex > nextKeyIndex && nextKeyIndex !== -1) valueIndex = -1;
    let name = url.slice(keyIndex + 1, valueIndex === -1 ? nextKeyIndex === -1 ? void 0 : nextKeyIndex : valueIndex);
    if (encoded) name = _decodeURI(name);
    keyIndex = nextKeyIndex;
    if (name === "") continue;
    let value;
    if (valueIndex === -1) value = "";
    else {
      value = url.slice(valueIndex + 1, nextKeyIndex === -1 ? void 0 : nextKeyIndex);
      if (encoded) value = _decodeURI(value);
    }
    if (multiple) {
      if (!(results[name] && Array.isArray(results[name]))) results[name] = [];
      results[name].push(value);
    } else results[name] ??= value;
  }
  return key ? results[key] : results;
};
var getQueryParam = _getQueryParam;
var getQueryParams = (url, key) => {
  return _getQueryParam(url, key, true);
};
var decodeURIComponent_ = decodeURIComponent;

// node_modules/hono/dist/request.js
var HonoRequest = class {
  /**
  * `.raw` can get the raw Request object.
  *
  * @see {@link https://hono.dev/docs/api/request#raw}
  *
  * @example
  * ```ts
  * // For Cloudflare Workers
  * app.post('/', async (c) => {
  *   const metadata = c.req.raw.cf?.hostMetadata?
  *   ...
  * })
  * ```
  */
  raw;
  #validatedData;
  #matchResult;
  routeIndex = 0;
  /**
  * `.path` can get the pathname of the request.
  *
  * @see {@link https://hono.dev/docs/api/request#path}
  *
  * @example
  * ```ts
  * app.get('/about/me', (c) => {
  *   const pathname = c.req.path // `/about/me`
  * })
  * ```
  */
  path;
  bodyCache = {};
  constructor(request, path = "/", matchResult = [[]]) {
    this.raw = request;
    this.path = path;
    this.#matchResult = matchResult;
  }
  param(key) {
    return key ? this.#getDecodedParam(key) : this.#getAllDecodedParams();
  }
  #getDecodedParam(key) {
    const paramKey = this.#matchResult[0][this.routeIndex]?.[1][key];
    const param = this.#getParamValue(paramKey);
    return param && tryDecodeURIComponent(param);
  }
  #getAllDecodedParams() {
    const decoded = {};
    const keys = Object.keys(this.#matchResult[0][this.routeIndex]?.[1] ?? {});
    for (const key of keys) {
      const value = this.#getParamValue(this.#matchResult[0][this.routeIndex][1][key]);
      if (value !== void 0) decoded[key] = tryDecodeURIComponent(value);
    }
    return decoded;
  }
  #getParamValue(paramKey) {
    return this.#matchResult[1] ? this.#matchResult[1][paramKey] : paramKey;
  }
  query(key) {
    return getQueryParam(this.url, key);
  }
  queries(key) {
    return getQueryParams(this.url, key);
  }
  header(name) {
    if (name) return this.raw.headers.get(name) ?? void 0;
    const headerData = /* @__PURE__ */ Object.create(null);
    this.raw.headers.forEach((value, key) => {
      headerData[key] = value;
    });
    return headerData;
  }
  async parseBody(options) {
    return parseBody(this, options);
  }
  #cachedBody = (key) => {
    const { bodyCache, raw: raw2 } = this;
    const cachedBody = bodyCache[key];
    if (cachedBody) return cachedBody;
    for (const anyCachedKey in bodyCache) return bodyCache[anyCachedKey].then((body) => {
      if (anyCachedKey === "json") body = JSON.stringify(body);
      const contentType = anyCachedKey === "formData" ? void 0 : raw2.headers.get("content-type");
      return new Response(body, { headers: contentType ? { "Content-Type": contentType } : void 0 })[key]();
    });
    return bodyCache[key] = raw2[key]();
  };
  /**
  * `.json()` can parse Request body of type `application/json`
  *
  * @see {@link https://hono.dev/docs/api/request#json}
  *
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.json()
  * })
  * ```
  */
  json() {
    return this.#cachedBody("text").then((text) => JSON.parse(text));
  }
  /**
  * `.text()` can parse Request body of type `text/plain`
  *
  * @see {@link https://hono.dev/docs/api/request#text}
  *
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.text()
  * })
  * ```
  */
  text() {
    return this.#cachedBody("text");
  }
  /**
  * `.arrayBuffer()` parse Request body as an `ArrayBuffer`
  *
  * @see {@link https://hono.dev/docs/api/request#arraybuffer}
  *
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.arrayBuffer()
  * })
  * ```
  */
  arrayBuffer() {
    return this.#cachedBody("arrayBuffer");
  }
  /**
  * `.bytes()` parses the request body as a `Uint8Array`.
  *
  * @see {@link https://hono.dev/docs/api/request#bytes}
  *
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.bytes()
  * })
  * ```
  */
  bytes() {
    return this.#cachedBody("arrayBuffer").then((buffer) => new Uint8Array(buffer));
  }
  /**
  * Parses the request body as a `Blob`.
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.blob();
  * });
  * ```
  * @see https://hono.dev/docs/api/request#blob
  */
  blob() {
    return this.#cachedBody("blob");
  }
  /**
  * Parses the request body as `FormData`.
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.formData();
  * });
  * ```
  * @see https://hono.dev/docs/api/request#formdata
  */
  formData() {
    return this.#cachedBody("formData");
  }
  /**
  * Adds validated data to the request.
  *
  * @param target - The target of the validation.
  * @param data - The validated data to add.
  */
  addValidatedData(target, data) {
    (this.#validatedData ??= {})[target] = data;
  }
  valid(target) {
    return this.#validatedData?.[target];
  }
  /**
  * `.url()` can get the request url strings.
  *
  * @see {@link https://hono.dev/docs/api/request#url}
  *
  * @example
  * ```ts
  * app.get('/about/me', (c) => {
  *   const url = c.req.url // `http://localhost:8787/about/me`
  *   ...
  * })
  * ```
  */
  get url() {
    return this.raw.url;
  }
  /**
  * `.method()` can get the method name of the request.
  *
  * @see {@link https://hono.dev/docs/api/request#method}
  *
  * @example
  * ```ts
  * app.get('/about/me', (c) => {
  *   const method = c.req.method // `GET`
  * })
  * ```
  */
  get method() {
    return this.raw.method;
  }
  get [GET_MATCH_RESULT]() {
    return this.#matchResult;
  }
  /**
  * `.matchedRoutes()` can return a matched route in the handler
  *
  * @deprecated
  *
  * Use matchedRoutes helper defined in "hono/route" instead.
  *
  * @see {@link https://hono.dev/docs/api/request#matchedroutes}
  *
  * @example
  * ```ts
  * app.use('*', async function logger(c, next) {
  *   await next()
  *   c.req.matchedRoutes.forEach(({ handler, method, path }, i) => {
  *     const name = handler.name || (handler.length < 2 ? '[handler]' : '[middleware]')
  *     console.log(
  *       method,
  *       ' ',
  *       path,
  *       ' '.repeat(Math.max(10 - path.length, 0)),
  *       name,
  *       i === c.req.routeIndex ? '<- respond from here' : ''
  *     )
  *   })
  * })
  * ```
  */
  get matchedRoutes() {
    return this.#matchResult[0].map(([[, route]]) => route);
  }
  /**
  * `routePath()` can retrieve the path registered within the handler
  *
  * @deprecated
  *
  * Use routePath helper defined in "hono/route" instead.
  *
  * @see {@link https://hono.dev/docs/api/request#routepath}
  *
  * @example
  * ```ts
  * app.get('/posts/:id', (c) => {
  *   return c.json({ path: c.req.routePath })
  * })
  * ```
  */
  get routePath() {
    return this.#matchResult[0].map(([[, route]]) => route)[this.routeIndex].path;
  }
};

// node_modules/hono/dist/utils/html.js
var HtmlEscapedCallbackPhase = {
  Stringify: 1,
  BeforeStream: 2,
  Stream: 3
};
var raw = (value, callbacks) => {
  const escapedString = new String(value);
  escapedString.isEscaped = true;
  escapedString.callbacks = callbacks;
  return escapedString;
};
var resolveCallback = async (str, phase, preserveCallbacks, context, buffer) => {
  if (typeof str === "object" && !(str instanceof String)) {
    if (!(str instanceof Promise)) str = str.toString();
    if (str instanceof Promise) str = await str;
  }
  const callbacks = str.callbacks;
  if (!callbacks?.length) return Promise.resolve(str);
  if (buffer) buffer[0] += str;
  else buffer = [str];
  const resStr = Promise.all(callbacks.map((c) => c({
    phase,
    buffer,
    context
  }))).then((res) => Promise.all(res.filter(Boolean).map((str2) => resolveCallback(str2, phase, false, context, buffer))).then(() => buffer[0]));
  if (preserveCallbacks) return raw(await resStr, callbacks);
  else return resStr;
};

// node_modules/hono/dist/context.js
var TEXT_PLAIN = "text/plain; charset=UTF-8";
var setDefaultContentType = (contentType, headers) => {
  return {
    "Content-Type": contentType,
    ...headers
  };
};
var createResponseInstance = (body, init) => new Response(body, init);
var Context = class {
  #rawRequest;
  #req;
  /**
  * `.env` can get bindings (environment variables, secrets, KV namespaces, D1 database, R2 bucket etc.) in Cloudflare Workers.
  *
  * @see {@link https://hono.dev/docs/api/context#env}
  *
  * @example
  * ```ts
  * // Environment object for Cloudflare Workers
  * app.get('*', async c => {
  *   const counter = c.env.COUNTER
  * })
  * ```
  */
  env = {};
  #var;
  finalized = false;
  /**
  * `.error` can get the error object from the middleware if the Handler throws an error.
  *
  * @see {@link https://hono.dev/docs/api/context#error}
  *
  * @example
  * ```ts
  * app.use('*', async (c, next) => {
  *   await next()
  *   if (c.error) {
  *     // do something...
  *   }
  * })
  * ```
  */
  error;
  #status;
  #executionCtx;
  #res;
  #layout;
  #renderer;
  #notFoundHandler;
  #preparedHeaders;
  #matchResult;
  #path;
  /**
  * Creates an instance of the Context class.
  *
  * @param req - The Request object.
  * @param options - Optional configuration options for the context.
  */
  constructor(req, options) {
    this.#rawRequest = req;
    if (options) {
      this.#executionCtx = options.executionCtx;
      this.env = options.env;
      this.#notFoundHandler = options.notFoundHandler;
      this.#path = options.path;
      this.#matchResult = options.matchResult;
    }
  }
  /**
  * `.req` is the instance of {@link HonoRequest}.
  */
  get req() {
    this.#req ??= new HonoRequest(this.#rawRequest, this.#path, this.#matchResult);
    return this.#req;
  }
  /**
  * @see {@link https://hono.dev/docs/api/context#event}
  * The FetchEvent associated with the current request.
  *
  * @throws Will throw an error if the context does not have a FetchEvent.
  */
  get event() {
    if (this.#executionCtx && "respondWith" in this.#executionCtx) return this.#executionCtx;
    else throw Error("This context has no FetchEvent");
  }
  /**
  * @see {@link https://hono.dev/docs/api/context#executionctx}
  * The ExecutionContext associated with the current request.
  *
  * @throws Will throw an error if the context does not have an ExecutionContext.
  */
  get executionCtx() {
    if (this.#executionCtx) return this.#executionCtx;
    else throw Error("This context has no ExecutionContext");
  }
  /**
  * @see {@link https://hono.dev/docs/api/context#res}
  * The Response object for the current request.
  */
  get res() {
    return this.#res ||= createResponseInstance(null, { headers: this.#preparedHeaders ??= new Headers() });
  }
  /**
  * Sets the Response object for the current request.
  *
  * @param _res - The Response object to set.
  */
  set res(_res) {
    if (this.#res && _res) {
      _res = createResponseInstance(_res.body, _res);
      for (const [k, v] of this.#res.headers.entries()) {
        if (k === "content-type") continue;
        if (k === "set-cookie") {
          const cookies = this.#res.headers.getSetCookie();
          _res.headers.delete("set-cookie");
          for (const cookie of cookies) _res.headers.append("set-cookie", cookie);
        } else _res.headers.set(k, v);
      }
    }
    this.#res = _res;
    this.finalized = true;
  }
  /**
  * `.render()` can create a response within a layout.
  *
  * @see {@link https://hono.dev/docs/api/context#render-setrenderer}
  *
  * @example
  * ```ts
  * app.get('/', (c) => {
  *   return c.render('Hello!')
  * })
  * ```
  */
  render = (...args) => {
    this.#renderer ??= (content) => this.html(content);
    return this.#renderer(...args);
  };
  /**
  * Sets the layout for the response.
  *
  * @param layout - The layout to set.
  * @returns The layout function.
  */
  setLayout = (layout) => this.#layout = layout;
  /**
  * Gets the current layout for the response.
  *
  * @returns The current layout function.
  */
  getLayout = () => this.#layout;
  /**
  * `.setRenderer()` can set the layout in the custom middleware.
  *
  * @see {@link https://hono.dev/docs/api/context#render-setrenderer}
  *
  * @example
  * ```tsx
  * app.use('*', async (c, next) => {
  *   c.setRenderer((content) => {
  *     return c.html(
  *       <html>
  *         <body>
  *           <p>{content}</p>
  *         </body>
  *       </html>
  *     )
  *   })
  *   await next()
  * })
  * ```
  */
  setRenderer = (renderer) => {
    this.#renderer = renderer;
  };
  /**
  * `.header()` can set headers.
  *
  * @see {@link https://hono.dev/docs/api/context#header}
  *
  * @example
  * ```ts
  * app.get('/welcome', (c) => {
  *   // Set headers
  *   c.header('X-Message', 'Hello!')
  *   c.header('Content-Type', 'text/plain')
  *
  *   // Append multiple headers using the append option (e.g. Vary)
  *   c.header('Vary', 'Accept-Encoding', { append: true })
  *   c.header('Vary', 'User-Agent', { append: true })
  *
  *   return c.body('Thank you for coming')
  * })
  * ```
  */
  header = (name, value, options) => {
    if (this.finalized) this.#res = createResponseInstance(this.#res.body, this.#res);
    const headers = this.#res ? this.#res.headers : this.#preparedHeaders ??= new Headers();
    if (value === void 0) headers.delete(name);
    else if (options?.append) headers.append(name, value);
    else headers.set(name, value);
  };
  status = (status) => {
    this.#status = status;
  };
  /**
  * `.set()` can set the value specified by the key.
  *
  * @see {@link https://hono.dev/docs/api/context#set-get}
  *
  * @example
  * ```ts
  * app.use('*', async (c, next) => {
  *   c.set('message', 'Hono is hot!!')
  *   await next()
  * })
  * ```
  */
  set = (key, value) => {
    this.#var ??= /* @__PURE__ */ new Map();
    this.#var.set(key, value);
  };
  /**
  * `.get()` can use the value specified by the key.
  *
  * @see {@link https://hono.dev/docs/api/context#set-get}
  *
  * @example
  * ```ts
  * app.get('/', (c) => {
  *   const message = c.get('message')
  *   return c.text(`The message is "${message}"`)
  * })
  * ```
  */
  get = (key) => {
    return this.#var ? this.#var.get(key) : void 0;
  };
  /**
  * `.var` can access the value of a variable.
  *
  * @see {@link https://hono.dev/docs/api/context#var}
  *
  * @example
  * ```ts
  * const result = c.var.client.oneMethod()
  * ```
  */
  get var() {
    if (!this.#var) return {};
    return Object.fromEntries(this.#var);
  }
  #newResponse(data, arg, headers) {
    let responseHeaders = this.#res ? new Headers(this.#res.headers) : this.#preparedHeaders;
    if (typeof arg === "object" && arg.headers) {
      responseHeaders ??= new Headers();
      for (const [key, value] of new Headers(arg.headers)) if (key === "set-cookie") responseHeaders.append(key, value);
      else responseHeaders.set(key, value);
    }
    if (headers) {
      if (!responseHeaders) {
        let count = 0;
        for (const k in headers) if (++count > 1 || typeof headers[k] !== "string") {
          responseHeaders = new Headers();
          break;
        }
      }
      if (responseHeaders) for (const k in headers) {
        const v = headers[k];
        if (typeof v === "string") responseHeaders.set(k, v);
        else {
          responseHeaders.delete(k);
          for (const v2 of v) responseHeaders.append(k, v2);
        }
      }
    }
    const status = typeof arg === "number" ? arg : arg?.status ?? this.#status;
    return createResponseInstance(data, {
      status,
      headers: responseHeaders ?? headers
    });
  }
  newResponse = (...args) => this.#newResponse(...args);
  /**
  * `.body()` can return the HTTP response.
  * You can set headers with `.header()` and set HTTP status code with `.status`.
  * This can also be set in `.text()`, `.json()` and so on.
  *
  * @see {@link https://hono.dev/docs/api/context#body}
  *
  * @example
  * ```ts
  * app.get('/welcome', (c) => {
  *   // Set headers
  *   c.header('X-Message', 'Hello!')
  *   c.header('Content-Type', 'text/plain')
  *   // Set HTTP status code
  *   c.status(201)
  *
  *   // Return the response body
  *   return c.body('Thank you for coming')
  * })
  * ```
  */
  body = (data, arg, headers) => this.#newResponse(data, arg, headers);
  /**
  * `.text()` can render text as `Content-Type:text/plain`.
  *
  * @see {@link https://hono.dev/docs/api/context#text}
  *
  * @example
  * ```ts
  * app.get('/say', (c) => {
  *   return c.text('Hello!')
  * })
  * ```
  */
  text = (text, arg, headers) => {
    return !this.#preparedHeaders && !this.#status && !arg && !headers && !this.finalized ? new Response(text) : this.#newResponse(text, arg, setDefaultContentType(TEXT_PLAIN, headers));
  };
  /**
  * `.json()` can render JSON as `Content-Type:application/json`.
  *
  * @see {@link https://hono.dev/docs/api/context#json}
  *
  * @example
  * ```ts
  * app.get('/api', (c) => {
  *   return c.json({ message: 'Hello!' })
  * })
  * ```
  */
  json = (object, arg, headers) => {
    return this.#newResponse(JSON.stringify(object), arg, setDefaultContentType("application/json", headers));
  };
  html = (html, arg, headers) => {
    const res = (html2) => this.#newResponse(html2, arg, setDefaultContentType("text/html; charset=UTF-8", headers));
    return typeof html === "object" ? resolveCallback(html, HtmlEscapedCallbackPhase.Stringify, false, {}).then(res) : res(html);
  };
  /**
  * `.redirect()` can Redirect, default status code is 302.
  *
  * @see {@link https://hono.dev/docs/api/context#redirect}
  *
  * @example
  * ```ts
  * app.get('/redirect', (c) => {
  *   return c.redirect('/')
  * })
  * app.get('/redirect-permanently', (c) => {
  *   return c.redirect('/', 301)
  * })
  * ```
  */
  redirect = (location, status) => {
    const locationString = String(location);
    this.header("Location", !/[^\x00-\xFF]/.test(locationString) ? locationString : encodeURI(locationString));
    return this.newResponse(null, status ?? 302);
  };
  /**
  * `.notFound()` can return the Not Found Response.
  *
  * @see {@link https://hono.dev/docs/api/context#notfound}
  *
  * @example
  * ```ts
  * app.get('/notfound', (c) => {
  *   return c.notFound()
  * })
  * ```
  */
  notFound = () => {
    this.#notFoundHandler ??= () => createResponseInstance();
    return this.#notFoundHandler(this);
  };
};

// node_modules/hono/dist/compose.js
var compose = (middleware, onError, onNotFound) => {
  return (context, next) => {
    let index = -1;
    return dispatch(0);
    async function dispatch(i) {
      if (i <= index) throw new Error("next() called multiple times");
      index = i;
      let res;
      let isError = false;
      let handler;
      if (middleware[i]) {
        handler = middleware[i][0][0];
        context.req.routeIndex = i;
      } else handler = i === middleware.length && next || void 0;
      if (handler) try {
        res = await handler(context, () => dispatch(i + 1));
      } catch (err) {
        if (err instanceof Error && onError) {
          context.error = err;
          res = await onError(err, context);
          isError = true;
        } else throw err;
      }
      else if (context.finalized === false && onNotFound) res = await onNotFound(context);
      if (res && (context.finalized === false || isError)) context.res = res;
      return context;
    }
  };
};

// node_modules/hono/dist/router.js
var METHODS = [
  "get",
  "post",
  "put",
  "delete",
  "options",
  "patch",
  "query"
];
var MESSAGE_MATCHER_IS_ALREADY_BUILT = "Can not add a route since the matcher is already built.";
var UnsupportedPathError = class extends Error {
};

// node_modules/hono/dist/utils/constants.js
var COMPOSED_HANDLER = "__COMPOSED_HANDLER";

// node_modules/hono/dist/hono-base.js
var notFoundHandler = (c) => {
  return c.text("404 Not Found", 404);
};
var errorHandler = (err, c) => {
  if ("getResponse" in err) {
    const res = err.getResponse();
    return c.newResponse(res.body, res);
  }
  console.error(err);
  return c.text("Internal Server Error", 500);
};
var Hono = class Hono2 {
  get;
  post;
  put;
  delete;
  options;
  patch;
  query;
  all;
  on;
  use;
  router;
  getPath;
  _basePath = "/";
  #path = "/";
  routes = [];
  constructor(options = {}) {
    [...METHODS, "all"].forEach((method) => {
      this[method] = (args1, ...args) => {
        const methodName = method.toUpperCase();
        if (typeof args1 === "string") this.#path = args1;
        else this.#addRoute(methodName, this.#path, args1);
        args.forEach((handler) => {
          this.#addRoute(methodName, this.#path, handler);
        });
        return this;
      };
    });
    this.on = (method, path, ...handlers) => {
      for (const p of [path].flat()) {
        this.#path = p;
        for (const m of [method].flat()) {
          const methodName = m.toUpperCase();
          for (const handler of handlers) this.#addRoute(methodName, this.#path, handler);
        }
      }
      return this;
    };
    this.use = (arg1, ...handlers) => {
      if (typeof arg1 === "string") this.#path = arg1;
      else {
        this.#path = "*";
        handlers.unshift(arg1);
      }
      handlers.forEach((handler) => {
        this.#addRoute("ALL", this.#path, handler);
      });
      return this;
    };
    const { strict, ...optionsWithoutStrict } = options;
    Object.assign(this, optionsWithoutStrict);
    this.getPath = strict ?? true ? options.getPath ?? getPath : getPathNoStrict;
  }
  #clone() {
    const clone = new Hono2({
      router: this.router,
      getPath: this.getPath
    });
    clone.errorHandler = this.errorHandler;
    clone.#notFoundHandler = this.#notFoundHandler;
    clone.routes = this.routes;
    return clone;
  }
  #notFoundHandler = notFoundHandler;
  errorHandler = errorHandler;
  /**
  * `.route()` allows grouping other Hono instance in routes.
  *
  * @see {@link https://hono.dev/docs/api/routing#grouping}
  *
  * @param {string} path - base Path
  * @param {Hono} app - other Hono instance
  * @returns {Hono} routed Hono instance
  *
  * @example
  * ```ts
  * const app = new Hono()
  * const app2 = new Hono()
  *
  * app2.get("/user", (c) => c.text("user"))
  * app.route("/api", app2) // GET /api/user
  * ```
  */
  route(path, app2) {
    const subApp = this.basePath(path);
    app2.routes.map((r) => {
      let handler;
      if (app2.errorHandler === errorHandler) handler = r.handler;
      else {
        handler = async (c, next) => (await compose([], app2.errorHandler)(c, () => r.handler(c, next))).res;
        handler[COMPOSED_HANDLER] = r.handler;
      }
      subApp.#addRoute(r.method, r.path, handler, r.basePath);
    });
    return this;
  }
  /**
  * `.basePath()` allows base paths to be specified.
  *
  * @see {@link https://hono.dev/docs/api/routing#base-path}
  *
  * @param {string} path - base Path
  * @returns {Hono} changed Hono instance
  *
  * @example
  * ```ts
  * const api = new Hono().basePath('/api')
  * ```
  */
  basePath(path) {
    const subApp = this.#clone();
    subApp._basePath = mergePath(this._basePath, path);
    return subApp;
  }
  /**
  * `.onError()` handles an error and returns a customized Response.
  *
  * @see {@link https://hono.dev/docs/api/hono#error-handling}
  *
  * @param {ErrorHandler} handler - request Handler for error
  * @returns {Hono} changed Hono instance
  *
  * @example
  * ```ts
  * app.onError((err, c) => {
  *   console.error(`${err}`)
  *   return c.text('Custom Error Message', 500)
  * })
  * ```
  */
  onError = (handler) => {
    this.errorHandler = handler;
    return this;
  };
  /**
  * `.notFound()` allows you to customize a Not Found Response.
  *
  * @see {@link https://hono.dev/docs/api/hono#not-found}
  *
  * @param {NotFoundHandler} handler - request handler for not-found
  * @returns {Hono} changed Hono instance
  *
  * @example
  * ```ts
  * app.notFound((c) => {
  *   return c.text('Custom 404 Message', 404)
  * })
  * ```
  */
  notFound = (handler) => {
    this.#notFoundHandler = handler;
    return this;
  };
  /**
  * `.mount()` allows you to mount applications built with other frameworks into your Hono application.
  *
  * @see {@link https://hono.dev/docs/api/hono#mount}
  *
  * @param {string} path - base Path
  * @param {Function} applicationHandler - other Request Handler
  * @param {MountOptions} [options] - options of `.mount()`
  * @returns {Hono} mounted Hono instance
  *
  * @example
  * ```ts
  * import { Router as IttyRouter } from 'itty-router'
  * import { Hono } from 'hono'
  * // Create itty-router application
  * const ittyRouter = IttyRouter()
  * // GET /itty-router/hello
  * ittyRouter.get('/hello', () => new Response('Hello from itty-router'))
  *
  * const app = new Hono()
  * app.mount('/itty-router', ittyRouter.handle)
  * ```
  *
  * @example
  * ```ts
  * const app = new Hono()
  * // Send the request to another application without modification.
  * app.mount('/app', anotherApp, {
  *   replaceRequest: (req) => req,
  * })
  * ```
  */
  mount(path, applicationHandler, options) {
    let replaceRequest;
    let optionHandler;
    if (options) {
      if (typeof options === "function") optionHandler = options;
      else {
        optionHandler = options.optionHandler;
        if (options.replaceRequest === false) replaceRequest = (request) => request;
        else replaceRequest = options.replaceRequest;
      }
    }
    const getOptions = optionHandler ? (c) => {
      const options2 = optionHandler(c);
      return Array.isArray(options2) ? options2 : [options2];
    } : (c) => {
      let executionContext = void 0;
      try {
        executionContext = c.executionCtx;
      } catch {
      }
      return [c.env, executionContext];
    };
    replaceRequest ||= (() => {
      const mergedPath = mergePath(this._basePath, path);
      const pathPrefixLength = mergedPath === "/" ? 0 : mergedPath.length;
      return (request) => {
        const url = new URL(request.url);
        url.pathname = this.getPath(request).slice(pathPrefixLength) || "/";
        return new Request(url, request);
      };
    })();
    const handler = async (c, next) => {
      const res = await applicationHandler(replaceRequest(c.req.raw), ...getOptions(c));
      if (res) return res;
      await next();
    };
    this.#addRoute("ALL", mergePath(path, "*"), handler);
    return this;
  }
  #addRoute(method, path, handler, baseRoutePath) {
    path = mergePath(this._basePath, path);
    const r = {
      basePath: baseRoutePath !== void 0 ? mergePath(this._basePath, baseRoutePath) : this._basePath,
      path,
      method,
      handler
    };
    this.router.add(method, path, [handler, r]);
    this.routes.push(r);
  }
  #handleError(err, c) {
    if (err instanceof Error) return this.errorHandler(err, c);
    throw err;
  }
  #dispatch(request, executionCtx, env, method) {
    if (method === "HEAD") return (async () => new Response(null, await this.#dispatch(request, executionCtx, env, "GET")))();
    const path = this.getPath(request, { env });
    const matchResult = this.router.match(method, path);
    const c = new Context(request, {
      path,
      matchResult,
      env,
      executionCtx,
      notFoundHandler: this.#notFoundHandler
    });
    if (matchResult[0].length === 1) {
      let res;
      try {
        res = matchResult[0][0][0][0](c, async () => {
          c.res = await this.#notFoundHandler(c);
        });
      } catch (err) {
        return this.#handleError(err, c);
      }
      return res instanceof Promise ? res.then((resolved) => resolved || (c.finalized ? c.res : this.#notFoundHandler(c))).catch((err) => this.#handleError(err, c)) : res ?? this.#notFoundHandler(c);
    }
    const composed = compose(matchResult[0], this.errorHandler, this.#notFoundHandler);
    return (async () => {
      try {
        const context = await composed(c);
        if (!context.finalized) throw new Error("Context is not finalized. Did you forget to return a Response object or `await next()`?");
        return context.res;
      } catch (err) {
        return this.#handleError(err, c);
      }
    })();
  }
  /**
  * `.fetch()` will be entry point of your app.
  *
  * @see {@link https://hono.dev/docs/api/hono#fetch}
  *
  * @param {Request} request - request Object of request
  * @param {Env} env - env Object
  * @param {ExecutionContext} executionCtx - context of execution
  * @returns {Response | Promise<Response>} response of request
  *
  */
  fetch = (request, ...rest) => {
    return this.#dispatch(request, rest[1], rest[0], request.method);
  };
  /**
  * `.request()` is a useful method for testing.
  * You can pass a URL or pathname to send a GET request.
  * app will return a Response object.
  * ```ts
  * test('GET /hello is ok', async () => {
  *   const res = await app.request('/hello')
  *   expect(res.status).toBe(200)
  * })
  * ```
  * @see https://hono.dev/docs/api/hono#request
  */
  request = (input, requestInit, Env, executionCtx) => {
    if (input instanceof Request) return this.fetch(requestInit ? new Request(input, requestInit) : input, Env, executionCtx);
    input = input.toString();
    return this.fetch(new Request(/^https?:\/\//.test(input) ? input : `http://localhost${mergePath("/", input)}`, requestInit), Env, executionCtx);
  };
  /**
  * `.fire()` automatically adds a global fetch event listener.
  * This can be useful for environments that adhere to the Service Worker API, such as non-ES module Cloudflare Workers.
  * @deprecated
  * Use `fire` from `hono/service-worker` instead.
  * ```ts
  * import { Hono } from 'hono'
  * import { fire } from 'hono/service-worker'
  *
  * const app = new Hono()
  * // ...
  * fire(app)
  * ```
  * @see https://hono.dev/docs/api/hono#fire
  * @see https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API
  * @see https://developers.cloudflare.com/workers/reference/migrate-to-module-workers/
  */
  fire = () => {
    addEventListener("fetch", (event) => {
      event.respondWith(this.#dispatch(event.request, event, void 0, event.request.method));
    });
  };
};

// node_modules/hono/dist/router/utils.js
var createNullObject = () => /* @__PURE__ */ Object.create(null);

// node_modules/hono/dist/router/reg-exp-router/matcher.js
var emptyParam = [];
function match(method, path) {
  const matchers = this.buildAllMatchers();
  const match2 = ((method2, path2) => {
    const matcher = matchers[method2] || matchers["ALL"];
    const staticMatch = matcher[2][path2];
    if (staticMatch) return staticMatch;
    const match3 = path2.match(matcher[0]);
    if (!match3) return [[], emptyParam];
    const index = match3.indexOf("", 1);
    return [matcher[1][index], match3];
  });
  this.match = match2;
  return match2(method, path);
}

// node_modules/hono/dist/router/reg-exp-router/node.js
var LABEL_REG_EXP_STR = "[^/]+";
var TAIL_WILDCARD_REG_EXP_STR = "(?:|/.*)";
var PATH_ERROR = /* @__PURE__ */ Symbol();
var regExpMetaChars = /* @__PURE__ */ new Set(".\\+*[^]$()");
function compareKey(a, b) {
  if (a.length === 1) return b.length === 1 ? a < b ? -1 : 1 : -1;
  if (b.length === 1) return 1;
  if (a === ".*" || a === "(?:|/.*)") return b === "(?:|/.*)" ? -1 : 1;
  else if (b === ".*" || b === "(?:|/.*)") return -1;
  if (a === "[^/]+") return 1;
  else if (b === "[^/]+") return -1;
  return a.length === b.length ? a < b ? -1 : 1 : b.length - a.length;
}
var Node = class Node2 {
  #index;
  #varIndex;
  #children = createNullObject();
  insert(tokens, index, paramMap, context, isStatic) {
    let node = this;
    for (let i = 0, len = tokens.length; i < len; i++) {
      const token = tokens[i];
      const pattern = token.length === 1 ? token === "*" ? i === len - 1 ? [
        "",
        "",
        ".*"
      ] : [
        "",
        "",
        LABEL_REG_EXP_STR
      ] : null : token === "/*" ? [
        "",
        "",
        TAIL_WILDCARD_REG_EXP_STR
      ] : token.match(/^\:([^\{\}]+)(?:\{(.+)\})?$/);
      let nextNode;
      if (pattern) {
        const name = pattern[1];
        let regexpStr = pattern[2] || "[^/]+";
        if (name && pattern[2]) {
          if (regexpStr === ".*") throw PATH_ERROR;
          regexpStr = regexpStr.replace(/^\((?!\?:)(?=[^)]+\)$)/, "(?:");
          if (/\((?!\?:)/.test(regexpStr)) throw PATH_ERROR;
          if (regexpStr.length === 1 && regExpMetaChars.has(regexpStr)) throw PATH_ERROR;
        }
        nextNode = node.#children[regexpStr];
        if (!nextNode) {
          if (regexpStr !== ".*" && regexpStr !== "(?:|/.*)") {
            for (const k in node.#children) if ((regexpStr.length > 1 || k.length > 1) && k !== ".*" && k !== "(?:|/.*)") throw PATH_ERROR;
          }
          nextNode = node.#children[regexpStr] = new Node2();
        }
        if (name !== "") {
          nextNode.#varIndex ??= context.varIndex++;
          paramMap.push([name, nextNode.#varIndex]);
        }
      } else {
        nextNode = node.#children[token];
        if (!nextNode) {
          for (const k in node.#children) if (k.length > 1 && k !== ".*" && k !== "(?:|/.*)") throw PATH_ERROR;
          nextNode = node.#children[token] = new Node2();
        }
      }
      node = nextNode;
    }
    if (node.#index !== void 0) throw PATH_ERROR;
    node.#index = isStatic ? -1 : index;
  }
  buildRegExpStr() {
    const strList = Object.keys(this.#children).sort(compareKey).map((k) => {
      const c = this.#children[k];
      const childStr = c.buildRegExpStr();
      return childStr === "" ? "" : (typeof c.#varIndex === "number" ? `(${k})@${c.#varIndex}` : regExpMetaChars.has(k) ? `\\${k}` : k) + childStr;
    }).filter(Boolean);
    if (typeof this.#index === "number" && this.#index !== -1) strList.unshift(`#${this.#index}`);
    if (strList.length === 0) return "";
    if (strList.length === 1) return strList[0];
    return "(?:" + strList.join("|") + ")";
  }
};

// node_modules/hono/dist/router/reg-exp-router/trie.js
var Trie = class {
  #context = { varIndex: 0 };
  #root = new Node();
  #index = 0;
  paths = createNullObject();
  insert(path, isStatic) {
    if (isStatic) {
      this.#root.insert(path.split(""), 0, [], this.#context, true);
      return;
    }
    const paramAssoc = [];
    const groups = [];
    let markedPath = path;
    for (let i = 0; ; ) {
      let replaced = false;
      markedPath = markedPath.replace(/\{[^}]+\}/g, (m) => {
        const mark = `@\\${i}`;
        groups[i] = [mark, m];
        i++;
        replaced = true;
        return mark;
      });
      if (!replaced) break;
    }
    const tokens = markedPath.match(/(?::[^\/]+)|(?:\/\*$)|./g) || [];
    for (let i = groups.length - 1; i >= 0; i--) {
      const [mark] = groups[i];
      for (let j = tokens.length - 1; j >= 0; j--) if (tokens[j].indexOf(mark) !== -1) {
        tokens[j] = tokens[j].replace(mark, groups[i][1]);
        break;
      }
    }
    this.#root.insert(tokens, this.#index, paramAssoc, this.#context, false);
    this.paths[path] = [this.#index++, paramAssoc];
  }
  buildRegExp() {
    let regexp = this.#root.buildRegExpStr();
    if (regexp === "") return [
      /^$/,
      [],
      []
    ];
    let captureIndex = 0;
    const indexReplacementMap = [];
    const paramReplacementMap = [];
    regexp = regexp.replace(/#(\d+)|@(\d+)|\.\*\$/g, (_, handlerIndex, paramIndex) => {
      if (handlerIndex !== void 0) {
        indexReplacementMap[++captureIndex] = Number(handlerIndex);
        return "$()";
      }
      if (paramIndex !== void 0) {
        paramReplacementMap[Number(paramIndex)] = ++captureIndex;
        return "";
      }
      return "";
    });
    return [
      new RegExp(`^${regexp}`),
      indexReplacementMap,
      paramReplacementMap
    ];
  }
};

// node_modules/hono/dist/router/reg-exp-router/router.js
var wildcardRegExpCache = createNullObject();
function buildWildcardRegExp(path) {
  return wildcardRegExpCache[path] ??= new RegExp(`^${path.replace(/\/:[^/{}]+(?:\{\[\^\/]\+})?(?=[/{]|$)|\/?\*$|([.\\+*[^\]$()?{}|])/g, (match2, metaChar) => metaChar ? `\\${metaChar}` : match2 === "/*" ? TAIL_WILDCARD_REG_EXP_STR : match2 === "*" ? ".*" : `/:${LABEL_REG_EXP_STR}`)}$`);
}
function findMiddleware(middleware, path) {
  for (const k of Object.keys(middleware).sort((a, b) => b.length - a.length)) if (buildWildcardRegExp(k).test(path)) return [...middleware[k]];
}
var RegExpRouter = class {
  name = "RegExpRouter";
  #middleware;
  #routes;
  #tries;
  constructor() {
    this.#middleware = { ["ALL"]: createNullObject() };
    this.#routes = { ["ALL"]: createNullObject() };
    this.#tries = { ["ALL"]: new Trie() };
  }
  #insertPath(method, path) {
    try {
      this.#tries[method].insert(path, !/\*|\/:/.test(path));
    } catch (e) {
      throw e === PATH_ERROR ? new UnsupportedPathError(path) : e;
    }
  }
  add(method, path, handler) {
    const middleware = this.#middleware;
    const routes = this.#routes;
    if (!middleware) throw new Error(MESSAGE_MATCHER_IS_ALREADY_BUILT);
    if (!middleware[method]) {
      this.#tries[method] = new Trie();
      for (const handlerMap of [middleware, routes]) {
        handlerMap[method] = createNullObject();
        for (const p in handlerMap["ALL"]) {
          handlerMap[method][p] = [...handlerMap["ALL"][p]];
          this.#insertPath(method, p);
        }
      }
    }
    if (path === "/*") path = "*";
    const methods = method === "ALL" ? Object.keys(middleware) : [method];
    if (/\*$/.test(path)) {
      const re = buildWildcardRegExp(path);
      for (const m of methods) if (!middleware[m][path]) {
        this.#insertPath(m, path);
        middleware[m][path] = findMiddleware(middleware[m], path) || findMiddleware(middleware["ALL"], path) || [];
      }
      for (const handlerMap of [middleware, routes]) for (const m of methods) for (const p in handlerMap[m]) re.test(p) && handlerMap[m][p].push([handler, path]);
      return;
    }
    const paths = checkOptionalParameter(path) || [path];
    for (const path2 of paths) for (const m of methods) {
      if (!routes[m][path2]) {
        this.#insertPath(m, path2);
        routes[m][path2] = findMiddleware(middleware[m], path2) || findMiddleware(middleware["ALL"], path2) || [];
      }
      routes[m][path2].push([handler, path2]);
    }
  }
  match = match;
  buildAllMatchers() {
    const matchers = createNullObject();
    for (const method of Object.keys(this.#routes)) matchers[method] = this.#buildMatcher(method);
    this.#middleware = this.#routes = this.#tries = void 0;
    wildcardRegExpCache = createNullObject();
    return matchers;
  }
  #buildMatcher(method) {
    const middleware = this.#middleware[method];
    const routes = this.#routes[method];
    const trie = this.#tries[method];
    const staticMap = createNullObject();
    const handlerData = [];
    const [regexp, indexReplacementMap, paramReplacementMap] = trie.buildRegExp();
    for (const r of [middleware, routes]) for (const path in r) {
      const handlers = r[path];
      const pathData = trie.paths[path];
      if (!pathData) {
        staticMap[path] = [handlers.map(([h]) => [h, createNullObject()]), emptyParam];
        continue;
      }
      handlerData[pathData[0]] = handlers.map(([h, handlerPath]) => [h, trie.paths[handlerPath][1].reduceRight((map, [key], i) => {
        map[key] = paramReplacementMap[pathData[1][i][1]];
        return map;
      }, createNullObject())]);
    }
    return [
      regexp,
      indexReplacementMap.map((i) => handlerData[i]),
      staticMap
    ];
  }
};

// node_modules/hono/dist/router/smart-router/router.js
var SmartRouter = class {
  name = "SmartRouter";
  #routers = [];
  #routes = [];
  constructor(init) {
    this.#routers = init.routers;
  }
  add(method, path, handler) {
    if (!this.#routes) throw new Error(MESSAGE_MATCHER_IS_ALREADY_BUILT);
    this.#routes.push([
      method,
      path,
      handler
    ]);
  }
  match(method, path) {
    if (!this.#routes) throw new Error("Fatal error");
    const routers = this.#routers;
    const routes = this.#routes;
    const len = routers.length;
    let i = 0;
    let res;
    for (; i < len; i++) {
      const router = routers[i];
      try {
        for (let i2 = 0, len2 = routes.length; i2 < len2; i2++) router.add(...routes[i2]);
        res = router.match(method, path);
      } catch (e) {
        if (e instanceof UnsupportedPathError) continue;
        throw e;
      }
      this.match = router.match.bind(router);
      this.#routers = [router];
      this.#routes = void 0;
      break;
    }
    if (i === len) throw new Error("Fatal error");
    this.name = `SmartRouter + ${this.activeRouter.name}`;
    return res;
  }
  get activeRouter() {
    if (this.#routes || this.#routers.length !== 1) throw new Error("No active router has been determined yet.");
    return this.#routers[0];
  }
};

// node_modules/hono/dist/router/trie-router/node.js
var emptyParams = createNullObject();
var order = 0;
var Node3 = class Node4 {
  #methods = [];
  #children = createNullObject();
  #patterns = [];
  #pattern;
  #params = emptyParams;
  insert(method, path, handler) {
    let curNode = this;
    const parts = splitRoutingPath(path);
    const possibleKeys = /* @__PURE__ */ new Set();
    let i = 0;
    for (const p of parts) {
      const nextP = parts[++i];
      const pattern = getPattern(p, nextP) || (nextP === void 0 && p && p.indexOf("*") === p.length - 1 ? p : null);
      const isParam = Array.isArray(pattern);
      const key = isParam ? pattern[0] : pattern || p;
      const child = curNode.#children[key] ||= new Node4();
      if (pattern && !child.#pattern) {
        child.#pattern = pattern;
        curNode.#patterns.push(child);
      }
      curNode = child;
      if (isParam) possibleKeys.add(pattern[1]);
    }
    curNode.#methods.push({ [method]: {
      handler,
      possibleKeys: [...possibleKeys],
      score: ++order
    } });
  }
  #pushHandlerSets(handlerSets, node, method, nodeParams, params) {
    for (let i = 0, len = node.#methods.length; i < len; i++) {
      const m = node.#methods[i];
      const handlerSet = m[method] || m["ALL"];
      if (handlerSet) {
        handlerSet.params = createNullObject();
        handlerSets.push(handlerSet);
        for (let i2 = 0, len2 = handlerSet.possibleKeys.length; i2 < len2; i2++) {
          const key = handlerSet.possibleKeys[i2];
          handlerSet.params[key] = params?.[key] && !i2 ? params[key] : nodeParams[key] ?? params?.[key];
        }
      }
    }
  }
  search(method, path) {
    const handlerSets = [];
    this.#params = emptyParams;
    let curNodes = [this];
    const parts = splitPath(path);
    const curNodesQueue = [];
    const len = parts.length;
    let partOffsets = null;
    for (let i = 0; i < len; i++) {
      const part = parts[i];
      const isLast = i === len - 1;
      const tempNodes = [];
      for (let j = 0, len2 = curNodes.length; j < len2; j++) {
        const node = curNodes[j];
        const nextNode = node.#children[part];
        if (nextNode) {
          nextNode.#params = node.#params;
          if (isLast) {
            if (nextNode.#children["*"]) this.#pushHandlerSets(handlerSets, nextNode.#children["*"], method, node.#params);
            this.#pushHandlerSets(handlerSets, nextNode, method, node.#params);
          } else tempNodes.push(nextNode);
        }
        for (const child of node.#patterns) {
          const pattern = child.#pattern;
          const params = node.#params === emptyParams ? {} : { ...node.#params };
          if (typeof pattern === "string") {
            if (pattern === "*" || part.startsWith(pattern.slice(0, -1))) {
              this.#pushHandlerSets(handlerSets, child, method, node.#params);
              if (pattern === "*") {
                child.#params = params;
                tempNodes.push(child);
              }
            }
            continue;
          }
          const [, name, matcher] = pattern;
          if (!part && matcher === true) continue;
          if (matcher !== true) {
            if (!partOffsets) {
              partOffsets = [];
              let offset = path[0] === "/" ? 1 : 0;
              for (let p = 0; p < len; p++) {
                partOffsets[p] = offset;
                offset += parts[p].length + 1;
              }
            }
            const restPathString = path.slice(partOffsets[i]);
            const m = matcher.exec(restPathString);
            if (m) {
              params[name] = m[0];
              this.#pushHandlerSets(handlerSets, child, method, node.#params, params);
              if (m[0].length === restPathString.length && child.#children["*"]) this.#pushHandlerSets(handlerSets, child.#children["*"], method, node.#params, params);
              for (const _ in child.#children) {
                child.#params = params;
                const componentCount = m[0].match(/\//g)?.length ?? 0;
                (curNodesQueue[componentCount] ||= []).push(child);
                break;
              }
              continue;
            }
          }
          if (matcher === true || matcher.test(part)) {
            params[name] = part;
            if (isLast) {
              this.#pushHandlerSets(handlerSets, child, method, params, node.#params);
              if (child.#children["*"]) this.#pushHandlerSets(handlerSets, child.#children["*"], method, params, node.#params);
            } else {
              child.#params = params;
              tempNodes.push(child);
            }
          }
        }
      }
      const shifted = curNodesQueue.shift();
      curNodes = shifted ? tempNodes.concat(shifted) : tempNodes;
    }
    if (handlerSets[1]) handlerSets.sort((a, b) => {
      return a.score - b.score;
    });
    return [handlerSets.map(({ handler, params }) => [handler, params])];
  }
};

// node_modules/hono/dist/router/trie-router/router.js
var TrieRouter = class {
  name = "TrieRouter";
  #node = new Node3();
  add(method, path, handler) {
    for (const result of checkOptionalParameter(path) || [path]) this.#node.insert(method, result, handler);
  }
  match(method, path) {
    return this.#node.search(method, path);
  }
};

// node_modules/hono/dist/hono.js
var Hono3 = class extends Hono {
  /**
  * Creates an instance of the Hono class.
  *
  * @param options - Optional configuration options for the Hono instance.
  */
  constructor(options = {}) {
    super(options);
    this.router = options.router ?? new SmartRouter({ routers: [new RegExpRouter(), new TrieRouter()] });
  }
};

// node_modules/hono/dist/middleware/cors/index.js
var cors = (options) => {
  const opts = {
    origin: "*",
    allowMethods: [
      "GET",
      "HEAD",
      "PUT",
      "POST",
      "DELETE",
      "PATCH",
      "QUERY"
    ],
    allowHeaders: [],
    exposeHeaders: [],
    ...options
  };
  const exposeHeadersStr = opts.exposeHeaders?.length ? opts.exposeHeaders.join(",") : void 0;
  const allowHeadersStr = opts.allowHeaders?.length ? opts.allowHeaders.join(",") : void 0;
  const findAllowOrigin = ((optsOrigin) => {
    if (typeof optsOrigin === "string") {
      if (optsOrigin === "*") return () => optsOrigin;
      else return (origin) => optsOrigin === origin ? origin : null;
    } else if (typeof optsOrigin === "function") return optsOrigin;
    else return (origin) => optsOrigin.includes(origin) ? origin : null;
  })(opts.origin);
  const findAllowMethods = ((optsAllowMethods) => {
    if (typeof optsAllowMethods === "function") return async (origin, c) => (await optsAllowMethods(origin, c)).join(",");
    else if (Array.isArray(optsAllowMethods)) {
      const methodsStr = optsAllowMethods.join(",");
      return () => methodsStr;
    } else return () => "";
  })(opts.allowMethods);
  return async function cors2(c, next) {
    function set(key, value) {
      c.res.headers.set(key, value);
    }
    const allowOrigin = await findAllowOrigin(c.req.header("origin") || "", c);
    if (allowOrigin) set("Access-Control-Allow-Origin", allowOrigin);
    if (opts.credentials) set("Access-Control-Allow-Credentials", "true");
    if (exposeHeadersStr) set("Access-Control-Expose-Headers", exposeHeadersStr);
    if (c.req.method === "OPTIONS") {
      if (opts.origin !== "*") c.res.headers.append("Vary", "Origin");
      if (opts.maxAge != null) set("Access-Control-Max-Age", opts.maxAge.toString());
      const allowMethods = await findAllowMethods(c.req.header("origin") || "", c);
      if (allowMethods) set("Access-Control-Allow-Methods", allowMethods);
      let headersStr = allowHeadersStr;
      if (!headersStr) {
        const requestHeaders = c.req.header("Access-Control-Request-Headers");
        if (requestHeaders) headersStr = requestHeaders.split(",").map((h) => h.trim()).join(",");
      }
      if (headersStr) {
        set("Access-Control-Allow-Headers", headersStr);
        c.res.headers.append("Vary", "Access-Control-Request-Headers");
      }
      c.res.headers.delete("Content-Length");
      c.res.headers.delete("Content-Type");
      return new Response(null, {
        headers: c.res.headers,
        status: 204,
        statusText: "No Content"
      });
    }
    await next();
    if (opts.origin !== "*") c.header("Vary", "Origin", { append: true });
  };
};

// node_modules/hono/dist/utils/jwt/jwa.js
var AlgorithmTypes = /* @__PURE__ */ (function(AlgorithmTypes2) {
  AlgorithmTypes2["HS256"] = "HS256";
  AlgorithmTypes2["HS384"] = "HS384";
  AlgorithmTypes2["HS512"] = "HS512";
  AlgorithmTypes2["RS256"] = "RS256";
  AlgorithmTypes2["RS384"] = "RS384";
  AlgorithmTypes2["RS512"] = "RS512";
  AlgorithmTypes2["PS256"] = "PS256";
  AlgorithmTypes2["PS384"] = "PS384";
  AlgorithmTypes2["PS512"] = "PS512";
  AlgorithmTypes2["ES256"] = "ES256";
  AlgorithmTypes2["ES384"] = "ES384";
  AlgorithmTypes2["ES512"] = "ES512";
  AlgorithmTypes2["EdDSA"] = "EdDSA";
  return AlgorithmTypes2;
})({});

// node_modules/hono/dist/utils/encode.js
var decodeBase64Url = (str) => {
  return decodeBase64(str.replace(/_|-/g, (m) => ({
    _: "/",
    "-": "+"
  })[m] ?? m));
};
var encodeBase64Url = (buf) => encodeBase64(buf).replace(/\/|\+/g, (m) => ({
  "/": "_",
  "+": "-"
})[m] ?? m);
var encodeBase64 = (buf) => {
  let binary = "";
  const bytes = new Uint8Array(buf);
  for (let i = 0, len = bytes.length; i < len; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
};
var decodeBase64 = (str) => {
  const binary = atob(str);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  const half = binary.length / 2;
  for (let i = 0, j = binary.length - 1; i <= half; i++, j--) {
    bytes[i] = binary.charCodeAt(i);
    bytes[j] = binary.charCodeAt(j);
  }
  return bytes;
};

// node_modules/hono/dist/utils/jwt/types.js
var JwtAlgorithmNotImplemented = class extends Error {
  constructor(alg) {
    super(`${alg} is not an implemented algorithm`);
    this.name = "JwtAlgorithmNotImplemented";
  }
};
var JwtAlgorithmRequired = class extends Error {
  constructor() {
    super('JWT verification requires "alg" option to be specified');
    this.name = "JwtAlgorithmRequired";
  }
};
var JwtAlgorithmMismatch = class extends Error {
  constructor(expected, actual) {
    super(`JWT algorithm mismatch: expected "${expected}", got "${actual}"`);
    this.name = "JwtAlgorithmMismatch";
  }
};
var JwtTokenInvalid = class extends Error {
  constructor(token) {
    super(`invalid JWT token: ${token}`);
    this.name = "JwtTokenInvalid";
  }
};
var JwtTokenNotBefore = class extends Error {
  constructor(token) {
    super(`token (${token}) is being used before it's valid`);
    this.name = "JwtTokenNotBefore";
  }
};
var JwtTokenExpired = class extends Error {
  constructor(token) {
    super(`token (${token}) expired`);
    this.name = "JwtTokenExpired";
  }
};
var JwtTokenIssuedAt = class extends Error {
  constructor(currentTimestamp, iat) {
    super(`Invalid "iat" claim, must be a valid number lower than "${currentTimestamp}" (iat: "${iat}")`);
    this.name = "JwtTokenIssuedAt";
  }
};
var JwtTokenIssuer = class extends Error {
  constructor(expected, iss) {
    super(`expected issuer "${expected}", got ${iss ? `"${iss}"` : "none"} `);
    this.name = "JwtTokenIssuer";
  }
};
var JwtHeaderInvalid = class extends Error {
  constructor(header) {
    super(`jwt header is invalid: ${JSON.stringify(header)}`);
    this.name = "JwtHeaderInvalid";
  }
};
var JwtHeaderRequiresKid = class extends Error {
  constructor(header) {
    super(`required "kid" in jwt header: ${JSON.stringify(header)}`);
    this.name = "JwtHeaderRequiresKid";
  }
};
var JwtSymmetricAlgorithmNotAllowed = class extends Error {
  constructor(alg) {
    super(`symmetric algorithm "${alg}" is not allowed for JWK verification`);
    this.name = "JwtSymmetricAlgorithmNotAllowed";
  }
};
var JwtAlgorithmNotAllowed = class extends Error {
  constructor(alg, allowedAlgorithms) {
    super(`algorithm "${alg}" is not in the allowed list: [${allowedAlgorithms.join(", ")}]`);
    this.name = "JwtAlgorithmNotAllowed";
  }
};
var JwtTokenSignatureMismatched = class extends Error {
  constructor(token) {
    super(`token(${token}) signature mismatched`);
    this.name = "JwtTokenSignatureMismatched";
  }
};
var JwtPayloadRequiresAud = class extends Error {
  constructor(payload) {
    super(`required "aud" in jwt payload: ${JSON.stringify(payload)}`);
    this.name = "JwtPayloadRequiresAud";
  }
};
var JwtTokenAudience = class extends Error {
  constructor(expected, aud) {
    super(`expected audience "${Array.isArray(expected) ? expected.join(", ") : expected}", got "${aud}"`);
    this.name = "JwtTokenAudience";
  }
};

// node_modules/hono/dist/utils/jwt/utf8.js
var utf8Encoder = new TextEncoder();
var utf8Decoder = new TextDecoder();

// node_modules/hono/dist/helper/adapter/index.js
var knownUserAgents = {
  deno: "Deno",
  bun: "Bun",
  workerd: "Cloudflare-Workers",
  node: "Node.js"
};
var getRuntimeKey = () => {
  const global = globalThis;
  if (typeof navigator !== "undefined" && typeof navigator.userAgent === "string") {
    for (const [runtimeKey, userAgent] of Object.entries(knownUserAgents)) if (checkUserAgentEquals(userAgent)) return runtimeKey;
  }
  if (typeof global?.EdgeRuntime === "string") return "edge-light";
  if (global?.fastly !== void 0) return "fastly";
  if (global?.process?.release?.name === "node") return "node";
  return "other";
};
var checkUserAgentEquals = (platform) => {
  return navigator.userAgent.startsWith(platform);
};

// node_modules/hono/dist/utils/jwt/jws.js
async function signing(privateKey, alg, data) {
  const algorithm = getKeyAlgorithm(alg);
  const cryptoKey = await importPrivateKey(privateKey, algorithm);
  return await crypto.subtle.sign(algorithm, cryptoKey, data);
}
async function verifying(publicKey, alg, signature, data) {
  const algorithm = getKeyAlgorithm(alg);
  const cryptoKey = await importPublicKey(publicKey, algorithm);
  return await crypto.subtle.verify(algorithm, cryptoKey, signature, data);
}
function pemToBinary(pem) {
  return decodeBase64(pem.replace(/-+(BEGIN|END).*?-+/g, "").replace(/\s/g, ""));
}
async function importPrivateKey(key, alg) {
  if (!crypto.subtle || !crypto.subtle.importKey) throw new Error("`crypto.subtle.importKey` is undefined. JWT auth middleware requires it.");
  if (isCryptoKey(key)) {
    if (key.type !== "private" && key.type !== "secret") throw new Error(`unexpected key type: CryptoKey.type is ${key.type}, expected private or secret`);
    return key;
  }
  const usages = ["sign"];
  if (typeof key === "object") return await crypto.subtle.importKey("jwk", key, alg, false, usages);
  if (key.includes("PRIVATE")) return await crypto.subtle.importKey("pkcs8", pemToBinary(key), alg, false, usages);
  return await crypto.subtle.importKey("raw", utf8Encoder.encode(key), alg, false, usages);
}
async function importPublicKey(key, alg) {
  if (!crypto.subtle || !crypto.subtle.importKey) throw new Error("`crypto.subtle.importKey` is undefined. JWT auth middleware requires it.");
  if (isCryptoKey(key)) {
    if (key.type === "public" || key.type === "secret") return key;
    key = await exportPublicJwkFrom(key);
  }
  if (typeof key === "string" && key.includes("PRIVATE")) key = await exportPublicJwkFrom(await crypto.subtle.importKey("pkcs8", pemToBinary(key), alg, true, ["sign"]));
  const usages = ["verify"];
  if (typeof key === "object") return await crypto.subtle.importKey("jwk", key, alg, false, usages);
  if (key.includes("PUBLIC")) return await crypto.subtle.importKey("spki", pemToBinary(key), alg, false, usages);
  return await crypto.subtle.importKey("raw", utf8Encoder.encode(key), alg, false, usages);
}
async function exportPublicJwkFrom(privateKey) {
  if (privateKey.type !== "private") throw new Error(`unexpected key type: ${privateKey.type}`);
  if (!privateKey.extractable) throw new Error("unexpected private key is unextractable");
  const jwk = await crypto.subtle.exportKey("jwk", privateKey);
  const { kty } = jwk;
  const { alg, e, n } = jwk;
  const { crv, x, y } = jwk;
  return {
    kty,
    alg,
    e,
    n,
    crv,
    x,
    y,
    key_ops: ["verify"]
  };
}
function getKeyAlgorithm(name) {
  switch (name) {
    case "HS256":
      return {
        name: "HMAC",
        hash: { name: "SHA-256" }
      };
    case "HS384":
      return {
        name: "HMAC",
        hash: { name: "SHA-384" }
      };
    case "HS512":
      return {
        name: "HMAC",
        hash: { name: "SHA-512" }
      };
    case "RS256":
      return {
        name: "RSASSA-PKCS1-v1_5",
        hash: { name: "SHA-256" }
      };
    case "RS384":
      return {
        name: "RSASSA-PKCS1-v1_5",
        hash: { name: "SHA-384" }
      };
    case "RS512":
      return {
        name: "RSASSA-PKCS1-v1_5",
        hash: { name: "SHA-512" }
      };
    case "PS256":
      return {
        name: "RSA-PSS",
        hash: { name: "SHA-256" },
        saltLength: 32
      };
    case "PS384":
      return {
        name: "RSA-PSS",
        hash: { name: "SHA-384" },
        saltLength: 48
      };
    case "PS512":
      return {
        name: "RSA-PSS",
        hash: { name: "SHA-512" },
        saltLength: 64
      };
    case "ES256":
      return {
        name: "ECDSA",
        hash: { name: "SHA-256" },
        namedCurve: "P-256"
      };
    case "ES384":
      return {
        name: "ECDSA",
        hash: { name: "SHA-384" },
        namedCurve: "P-384"
      };
    case "ES512":
      return {
        name: "ECDSA",
        hash: { name: "SHA-512" },
        namedCurve: "P-521"
      };
    case "EdDSA":
      return {
        name: "Ed25519",
        namedCurve: "Ed25519"
      };
    default:
      throw new JwtAlgorithmNotImplemented(name);
  }
}
function isCryptoKey(key) {
  if (getRuntimeKey() === "node" && !!crypto.webcrypto) return key instanceof crypto.webcrypto.CryptoKey;
  return key instanceof CryptoKey;
}

// node_modules/hono/dist/utils/jwt/jwt.js
var encodeJwtPart = (part) => encodeBase64Url(utf8Encoder.encode(JSON.stringify(part)).buffer).replace(/=/g, "");
var encodeSignaturePart = (buf) => encodeBase64Url(buf).replace(/=/g, "");
var decodeJwtPart = (part) => JSON.parse(utf8Decoder.decode(decodeBase64Url(part)));
function isTokenHeader(obj) {
  if (typeof obj === "object" && obj !== null) {
    const objWithAlg = obj;
    return "alg" in objWithAlg && Object.values(AlgorithmTypes).includes(objWithAlg.alg) && (!("typ" in objWithAlg) || objWithAlg.typ === "JWT");
  }
  return false;
}
var sign = async (payload, privateKey, alg = "HS256") => {
  const encodedPayload = encodeJwtPart(payload);
  let encodedHeader;
  if (typeof privateKey === "object" && "alg" in privateKey) {
    alg = privateKey.alg;
    encodedHeader = encodeJwtPart({
      alg,
      typ: "JWT",
      kid: privateKey.kid
    });
  } else encodedHeader = encodeJwtPart({
    alg,
    typ: "JWT"
  });
  const partialToken = `${encodedHeader}.${encodedPayload}`;
  const signaturePart = await signing(privateKey, alg, utf8Encoder.encode(partialToken));
  return `${partialToken}.${encodeSignaturePart(signaturePart)}`;
};
var verify = async (token, publicKey, algOrOptions) => {
  if (!algOrOptions) throw new JwtAlgorithmRequired();
  const { alg, iss, nbf = true, exp = true, iat = true, aud } = typeof algOrOptions === "string" ? { alg: algOrOptions } : algOrOptions;
  if (!alg) throw new JwtAlgorithmRequired();
  const tokenParts = token.split(".");
  if (tokenParts.length !== 3) throw new JwtTokenInvalid(token);
  const { header, payload } = decode(token);
  if (!isTokenHeader(header)) throw new JwtHeaderInvalid(header);
  if (header.alg !== alg) throw new JwtAlgorithmMismatch(alg, header.alg);
  const now = Math.floor(Date.now() / 1e3);
  if (nbf && payload.nbf !== void 0) {
    if (typeof payload.nbf !== "number" || !Number.isFinite(payload.nbf) || payload.nbf > now) throw new JwtTokenNotBefore(token);
  }
  if (exp && payload.exp !== void 0) {
    if (typeof payload.exp !== "number" || !Number.isFinite(payload.exp) || payload.exp <= now) throw new JwtTokenExpired(token);
  }
  if (iat && payload.iat !== void 0) {
    if (typeof payload.iat !== "number" || !Number.isFinite(payload.iat) || now < payload.iat) throw new JwtTokenIssuedAt(now, payload.iat);
  }
  if (iss) {
    if (!payload.iss) throw new JwtTokenIssuer(iss, null);
    if (typeof iss === "string" && payload.iss !== iss) throw new JwtTokenIssuer(iss, payload.iss);
    if (iss instanceof RegExp && !iss.test(payload.iss)) throw new JwtTokenIssuer(iss, payload.iss);
  }
  if (aud) {
    if (!payload.aud) throw new JwtPayloadRequiresAud(payload);
    if (!(Array.isArray(payload.aud) ? payload.aud : [payload.aud]).some((payloadAud) => aud instanceof RegExp ? aud.test(payloadAud) : typeof aud === "string" ? payloadAud === aud : Array.isArray(aud) && aud.includes(payloadAud))) throw new JwtTokenAudience(aud, payload.aud);
  }
  const headerPayload = token.substring(0, token.lastIndexOf("."));
  let signature;
  try {
    signature = decodeBase64Url(tokenParts[2]);
  } catch {
    throw new JwtTokenInvalid(token);
  }
  if (!await verifying(publicKey, alg, signature, utf8Encoder.encode(headerPayload))) throw new JwtTokenSignatureMismatched(token);
  return payload;
};
var symmetricAlgorithms = [
  "HS256",
  "HS384",
  "HS512"
];
var verifyWithJwks = async (token, options, init) => {
  const verifyOpts = options.verification || {};
  const header = decodeHeader(token);
  if (!isTokenHeader(header)) throw new JwtHeaderInvalid(header);
  if (!header.kid) throw new JwtHeaderRequiresKid(header);
  if (symmetricAlgorithms.includes(header.alg)) throw new JwtSymmetricAlgorithmNotAllowed(header.alg);
  if (!options.allowedAlgorithms.includes(header.alg)) throw new JwtAlgorithmNotAllowed(header.alg, options.allowedAlgorithms);
  let verifyKeys = options.keys ? [...options.keys] : void 0;
  if (options.jwks_uri) {
    const response = await fetch(options.jwks_uri, init);
    if (!response.ok) throw new Error(`failed to fetch JWKS from ${options.jwks_uri}`);
    const data = await response.json();
    if (!data.keys) throw new Error('invalid JWKS response. "keys" field is missing');
    if (!Array.isArray(data.keys)) throw new Error('invalid JWKS response. "keys" field is not an array');
    verifyKeys ??= [];
    verifyKeys.push(...data.keys);
  } else if (!verifyKeys) throw new Error('verifyWithJwks requires options for either "keys" or "jwks_uri" or both');
  const matchingKey = verifyKeys.find((key) => key.kid === header.kid);
  if (!matchingKey) throw new JwtTokenInvalid(token);
  if (matchingKey.alg && matchingKey.alg !== header.alg) throw new JwtAlgorithmMismatch(matchingKey.alg, header.alg);
  return await verify(token, matchingKey, {
    alg: header.alg,
    ...verifyOpts
  });
};
var decode = (token) => {
  const parts = token.split(".");
  if (parts.length !== 3) throw new JwtTokenInvalid(token);
  try {
    return {
      header: decodeJwtPart(parts[0]),
      payload: decodeJwtPart(parts[1])
    };
  } catch {
    throw new JwtTokenInvalid(token);
  }
};
var decodeHeader = (token) => {
  const parts = token.split(".");
  if (parts.length !== 3) throw new JwtTokenInvalid(token);
  try {
    return decodeJwtPart(parts[0]);
  } catch {
    throw new JwtTokenInvalid(token);
  }
};

// node_modules/hono/dist/utils/jwt/index.js
var Jwt = {
  sign,
  verify,
  decode,
  verifyWithJwks
};

// node_modules/hono/dist/middleware/jwt/jwt.js
var verifyWithJwks2 = Jwt.verifyWithJwks;
var verify2 = Jwt.verify;
var decode2 = Jwt.decode;
var sign2 = Jwt.sign;

// node_modules/bcryptjs/index.js
var import_crypto2 = __toESM(require_crypto(), 1);
var randomFallback = null;
function randomBytes(len) {
  try {
    return crypto.getRandomValues(new Uint8Array(len));
  } catch {
  }
  try {
    return import_crypto2.default.randomBytes(len);
  } catch {
  }
  if (!randomFallback) {
    throw Error(
      "Neither WebCryptoAPI nor a crypto module is available. Use bcrypt.setRandomFallback to set an alternative"
    );
  }
  return randomFallback(len);
}
function setRandomFallback(random) {
  randomFallback = random;
}
function genSaltSync(rounds, seed_length) {
  rounds = rounds || GENSALT_DEFAULT_LOG2_ROUNDS;
  if (typeof rounds !== "number")
    throw Error(
      "Illegal arguments: " + typeof rounds + ", " + typeof seed_length
    );
  if (rounds < 4) rounds = 4;
  else if (rounds > 31) rounds = 31;
  var salt = [];
  salt.push("$2b$");
  if (rounds < 10) salt.push("0");
  salt.push(rounds.toString());
  salt.push("$");
  salt.push(base64_encode(randomBytes(BCRYPT_SALT_LEN), BCRYPT_SALT_LEN));
  return salt.join("");
}
function genSalt(rounds, seed_length, callback) {
  if (typeof seed_length === "function")
    callback = seed_length, seed_length = void 0;
  if (typeof rounds === "function") callback = rounds, rounds = void 0;
  if (typeof rounds === "undefined") rounds = GENSALT_DEFAULT_LOG2_ROUNDS;
  else if (typeof rounds !== "number")
    throw Error("illegal arguments: " + typeof rounds);
  function _async(callback2) {
    nextTick(function() {
      try {
        callback2(null, genSaltSync(rounds));
      } catch (err) {
        callback2(err);
      }
    });
  }
  if (callback) {
    if (typeof callback !== "function")
      throw Error("Illegal callback: " + typeof callback);
    _async(callback);
  } else
    return new Promise(function(resolve, reject) {
      _async(function(err, res) {
        if (err) {
          reject(err);
          return;
        }
        resolve(res);
      });
    });
}
function hashSync(password, salt) {
  if (typeof salt === "undefined") salt = GENSALT_DEFAULT_LOG2_ROUNDS;
  if (typeof salt === "number") salt = genSaltSync(salt);
  if (typeof password !== "string" || typeof salt !== "string")
    throw Error("Illegal arguments: " + typeof password + ", " + typeof salt);
  return _hash(password, salt);
}
function hash(password, salt, callback, progressCallback) {
  function _async(callback2) {
    if (typeof password === "string" && typeof salt === "number")
      genSalt(salt, function(err, salt2) {
        _hash(password, salt2, callback2, progressCallback);
      });
    else if (typeof password === "string" && typeof salt === "string")
      _hash(password, salt, callback2, progressCallback);
    else
      nextTick(
        callback2.bind(
          this,
          Error("Illegal arguments: " + typeof password + ", " + typeof salt)
        )
      );
  }
  if (callback) {
    if (typeof callback !== "function")
      throw Error("Illegal callback: " + typeof callback);
    _async(callback);
  } else
    return new Promise(function(resolve, reject) {
      _async(function(err, res) {
        if (err) {
          reject(err);
          return;
        }
        resolve(res);
      });
    });
}
function safeStringCompare(known, unknown) {
  var diff = known.length ^ unknown.length;
  for (var i = 0; i < known.length; ++i) {
    diff |= known.charCodeAt(i) ^ unknown.charCodeAt(i);
  }
  return diff === 0;
}
function compareSync(password, hash2) {
  if (typeof password !== "string" || typeof hash2 !== "string")
    throw Error("Illegal arguments: " + typeof password + ", " + typeof hash2);
  if (hash2.length !== 60) return false;
  return safeStringCompare(
    hashSync(password, hash2.substring(0, hash2.length - 31)),
    hash2
  );
}
function compare(password, hashValue, callback, progressCallback) {
  function _async(callback2) {
    if (typeof password !== "string" || typeof hashValue !== "string") {
      nextTick(
        callback2.bind(
          this,
          Error(
            "Illegal arguments: " + typeof password + ", " + typeof hashValue
          )
        )
      );
      return;
    }
    if (hashValue.length !== 60) {
      nextTick(callback2.bind(this, null, false));
      return;
    }
    hash(
      password,
      hashValue.substring(0, 29),
      function(err, comp) {
        if (err) callback2(err);
        else callback2(null, safeStringCompare(comp, hashValue));
      },
      progressCallback
    );
  }
  if (callback) {
    if (typeof callback !== "function")
      throw Error("Illegal callback: " + typeof callback);
    _async(callback);
  } else
    return new Promise(function(resolve, reject) {
      _async(function(err, res) {
        if (err) {
          reject(err);
          return;
        }
        resolve(res);
      });
    });
}
function getRounds(hash2) {
  if (typeof hash2 !== "string")
    throw Error("Illegal arguments: " + typeof hash2);
  return parseInt(hash2.split("$")[2], 10);
}
function getSalt(hash2) {
  if (typeof hash2 !== "string")
    throw Error("Illegal arguments: " + typeof hash2);
  if (hash2.length !== 60)
    throw Error("Illegal hash length: " + hash2.length + " != 60");
  return hash2.substring(0, 29);
}
function truncates(password) {
  if (typeof password !== "string")
    throw Error("Illegal arguments: " + typeof password);
  return utf8Length(password) > 72;
}
var nextTick = typeof setImmediate === "function" ? setImmediate : typeof scheduler === "object" && typeof scheduler.postTask === "function" ? scheduler.postTask.bind(scheduler) : setTimeout;
function utf8Length(string) {
  var len = 0, c = 0;
  for (var i = 0; i < string.length; ++i) {
    c = string.charCodeAt(i);
    if (c < 128) len += 1;
    else if (c < 2048) len += 2;
    else if ((c & 64512) === 55296 && (string.charCodeAt(i + 1) & 64512) === 56320) {
      ++i;
      len += 4;
    } else len += 3;
  }
  return len;
}
function utf8Array(string) {
  var offset = 0, c1, c2;
  var buffer = new Array(utf8Length(string));
  for (var i = 0, k = string.length; i < k; ++i) {
    c1 = string.charCodeAt(i);
    if (c1 < 128) {
      buffer[offset++] = c1;
    } else if (c1 < 2048) {
      buffer[offset++] = c1 >> 6 | 192;
      buffer[offset++] = c1 & 63 | 128;
    } else if ((c1 & 64512) === 55296 && ((c2 = string.charCodeAt(i + 1)) & 64512) === 56320) {
      c1 = 65536 + ((c1 & 1023) << 10) + (c2 & 1023);
      ++i;
      buffer[offset++] = c1 >> 18 | 240;
      buffer[offset++] = c1 >> 12 & 63 | 128;
      buffer[offset++] = c1 >> 6 & 63 | 128;
      buffer[offset++] = c1 & 63 | 128;
    } else {
      buffer[offset++] = c1 >> 12 | 224;
      buffer[offset++] = c1 >> 6 & 63 | 128;
      buffer[offset++] = c1 & 63 | 128;
    }
  }
  return buffer;
}
var BASE64_CODE = "./ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789".split("");
var BASE64_INDEX = [
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  0,
  1,
  54,
  55,
  56,
  57,
  58,
  59,
  60,
  61,
  62,
  63,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  2,
  3,
  4,
  5,
  6,
  7,
  8,
  9,
  10,
  11,
  12,
  13,
  14,
  15,
  16,
  17,
  18,
  19,
  20,
  21,
  22,
  23,
  24,
  25,
  26,
  27,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  28,
  29,
  30,
  31,
  32,
  33,
  34,
  35,
  36,
  37,
  38,
  39,
  40,
  41,
  42,
  43,
  44,
  45,
  46,
  47,
  48,
  49,
  50,
  51,
  52,
  53,
  -1,
  -1,
  -1,
  -1,
  -1
];
function base64_encode(b, len) {
  var off = 0, rs = [], c1, c2;
  if (len <= 0 || len > b.length) throw Error("Illegal len: " + len);
  while (off < len) {
    c1 = b[off++] & 255;
    rs.push(BASE64_CODE[c1 >> 2 & 63]);
    c1 = (c1 & 3) << 4;
    if (off >= len) {
      rs.push(BASE64_CODE[c1 & 63]);
      break;
    }
    c2 = b[off++] & 255;
    c1 |= c2 >> 4 & 15;
    rs.push(BASE64_CODE[c1 & 63]);
    c1 = (c2 & 15) << 2;
    if (off >= len) {
      rs.push(BASE64_CODE[c1 & 63]);
      break;
    }
    c2 = b[off++] & 255;
    c1 |= c2 >> 6 & 3;
    rs.push(BASE64_CODE[c1 & 63]);
    rs.push(BASE64_CODE[c2 & 63]);
  }
  return rs.join("");
}
function base64_decode(s, len) {
  var off = 0, slen = s.length, olen = 0, rs = [], c1, c2, c3, c4, o, code;
  if (len <= 0) throw Error("Illegal len: " + len);
  while (off < slen - 1 && olen < len) {
    code = s.charCodeAt(off++);
    c1 = code < BASE64_INDEX.length ? BASE64_INDEX[code] : -1;
    code = s.charCodeAt(off++);
    c2 = code < BASE64_INDEX.length ? BASE64_INDEX[code] : -1;
    if (c1 == -1 || c2 == -1) break;
    o = c1 << 2 >>> 0;
    o |= (c2 & 48) >> 4;
    rs.push(String.fromCharCode(o));
    if (++olen >= len || off >= slen) break;
    code = s.charCodeAt(off++);
    c3 = code < BASE64_INDEX.length ? BASE64_INDEX[code] : -1;
    if (c3 == -1) break;
    o = (c2 & 15) << 4 >>> 0;
    o |= (c3 & 60) >> 2;
    rs.push(String.fromCharCode(o));
    if (++olen >= len || off >= slen) break;
    code = s.charCodeAt(off++);
    c4 = code < BASE64_INDEX.length ? BASE64_INDEX[code] : -1;
    o = (c3 & 3) << 6 >>> 0;
    o |= c4;
    rs.push(String.fromCharCode(o));
    ++olen;
  }
  var res = [];
  for (off = 0; off < olen; off++) res.push(rs[off].charCodeAt(0));
  return res;
}
var BCRYPT_SALT_LEN = 16;
var GENSALT_DEFAULT_LOG2_ROUNDS = 10;
var BLOWFISH_NUM_ROUNDS = 16;
var MAX_EXECUTION_TIME = 100;
var P_ORIG = [
  608135816,
  2242054355,
  320440878,
  57701188,
  2752067618,
  698298832,
  137296536,
  3964562569,
  1160258022,
  953160567,
  3193202383,
  887688300,
  3232508343,
  3380367581,
  1065670069,
  3041331479,
  2450970073,
  2306472731
];
var S_ORIG = [
  3509652390,
  2564797868,
  805139163,
  3491422135,
  3101798381,
  1780907670,
  3128725573,
  4046225305,
  614570311,
  3012652279,
  134345442,
  2240740374,
  1667834072,
  1901547113,
  2757295779,
  4103290238,
  227898511,
  1921955416,
  1904987480,
  2182433518,
  2069144605,
  3260701109,
  2620446009,
  720527379,
  3318853667,
  677414384,
  3393288472,
  3101374703,
  2390351024,
  1614419982,
  1822297739,
  2954791486,
  3608508353,
  3174124327,
  2024746970,
  1432378464,
  3864339955,
  2857741204,
  1464375394,
  1676153920,
  1439316330,
  715854006,
  3033291828,
  289532110,
  2706671279,
  2087905683,
  3018724369,
  1668267050,
  732546397,
  1947742710,
  3462151702,
  2609353502,
  2950085171,
  1814351708,
  2050118529,
  680887927,
  999245976,
  1800124847,
  3300911131,
  1713906067,
  1641548236,
  4213287313,
  1216130144,
  1575780402,
  4018429277,
  3917837745,
  3693486850,
  3949271944,
  596196993,
  3549867205,
  258830323,
  2213823033,
  772490370,
  2760122372,
  1774776394,
  2652871518,
  566650946,
  4142492826,
  1728879713,
  2882767088,
  1783734482,
  3629395816,
  2517608232,
  2874225571,
  1861159788,
  326777828,
  3124490320,
  2130389656,
  2716951837,
  967770486,
  1724537150,
  2185432712,
  2364442137,
  1164943284,
  2105845187,
  998989502,
  3765401048,
  2244026483,
  1075463327,
  1455516326,
  1322494562,
  910128902,
  469688178,
  1117454909,
  936433444,
  3490320968,
  3675253459,
  1240580251,
  122909385,
  2157517691,
  634681816,
  4142456567,
  3825094682,
  3061402683,
  2540495037,
  79693498,
  3249098678,
  1084186820,
  1583128258,
  426386531,
  1761308591,
  1047286709,
  322548459,
  995290223,
  1845252383,
  2603652396,
  3431023940,
  2942221577,
  3202600964,
  3727903485,
  1712269319,
  422464435,
  3234572375,
  1170764815,
  3523960633,
  3117677531,
  1434042557,
  442511882,
  3600875718,
  1076654713,
  1738483198,
  4213154764,
  2393238008,
  3677496056,
  1014306527,
  4251020053,
  793779912,
  2902807211,
  842905082,
  4246964064,
  1395751752,
  1040244610,
  2656851899,
  3396308128,
  445077038,
  3742853595,
  3577915638,
  679411651,
  2892444358,
  2354009459,
  1767581616,
  3150600392,
  3791627101,
  3102740896,
  284835224,
  4246832056,
  1258075500,
  768725851,
  2589189241,
  3069724005,
  3532540348,
  1274779536,
  3789419226,
  2764799539,
  1660621633,
  3471099624,
  4011903706,
  913787905,
  3497959166,
  737222580,
  2514213453,
  2928710040,
  3937242737,
  1804850592,
  3499020752,
  2949064160,
  2386320175,
  2390070455,
  2415321851,
  4061277028,
  2290661394,
  2416832540,
  1336762016,
  1754252060,
  3520065937,
  3014181293,
  791618072,
  3188594551,
  3933548030,
  2332172193,
  3852520463,
  3043980520,
  413987798,
  3465142937,
  3030929376,
  4245938359,
  2093235073,
  3534596313,
  375366246,
  2157278981,
  2479649556,
  555357303,
  3870105701,
  2008414854,
  3344188149,
  4221384143,
  3956125452,
  2067696032,
  3594591187,
  2921233993,
  2428461,
  544322398,
  577241275,
  1471733935,
  610547355,
  4027169054,
  1432588573,
  1507829418,
  2025931657,
  3646575487,
  545086370,
  48609733,
  2200306550,
  1653985193,
  298326376,
  1316178497,
  3007786442,
  2064951626,
  458293330,
  2589141269,
  3591329599,
  3164325604,
  727753846,
  2179363840,
  146436021,
  1461446943,
  4069977195,
  705550613,
  3059967265,
  3887724982,
  4281599278,
  3313849956,
  1404054877,
  2845806497,
  146425753,
  1854211946,
  1266315497,
  3048417604,
  3681880366,
  3289982499,
  290971e4,
  1235738493,
  2632868024,
  2414719590,
  3970600049,
  1771706367,
  1449415276,
  3266420449,
  422970021,
  1963543593,
  2690192192,
  3826793022,
  1062508698,
  1531092325,
  1804592342,
  2583117782,
  2714934279,
  4024971509,
  1294809318,
  4028980673,
  1289560198,
  2221992742,
  1669523910,
  35572830,
  157838143,
  1052438473,
  1016535060,
  1802137761,
  1753167236,
  1386275462,
  3080475397,
  2857371447,
  1040679964,
  2145300060,
  2390574316,
  1461121720,
  2956646967,
  4031777805,
  4028374788,
  33600511,
  2920084762,
  1018524850,
  629373528,
  3691585981,
  3515945977,
  2091462646,
  2486323059,
  586499841,
  988145025,
  935516892,
  3367335476,
  2599673255,
  2839830854,
  265290510,
  3972581182,
  2759138881,
  3795373465,
  1005194799,
  847297441,
  406762289,
  1314163512,
  1332590856,
  1866599683,
  4127851711,
  750260880,
  613907577,
  1450815602,
  3165620655,
  3734664991,
  3650291728,
  3012275730,
  3704569646,
  1427272223,
  778793252,
  1343938022,
  2676280711,
  2052605720,
  1946737175,
  3164576444,
  3914038668,
  3967478842,
  3682934266,
  1661551462,
  3294938066,
  4011595847,
  840292616,
  3712170807,
  616741398,
  312560963,
  711312465,
  1351876610,
  322626781,
  1910503582,
  271666773,
  2175563734,
  1594956187,
  70604529,
  3617834859,
  1007753275,
  1495573769,
  4069517037,
  2549218298,
  2663038764,
  504708206,
  2263041392,
  3941167025,
  2249088522,
  1514023603,
  1998579484,
  1312622330,
  694541497,
  2582060303,
  2151582166,
  1382467621,
  776784248,
  2618340202,
  3323268794,
  2497899128,
  2784771155,
  503983604,
  4076293799,
  907881277,
  423175695,
  432175456,
  1378068232,
  4145222326,
  3954048622,
  3938656102,
  3820766613,
  2793130115,
  2977904593,
  26017576,
  3274890735,
  3194772133,
  1700274565,
  1756076034,
  4006520079,
  3677328699,
  720338349,
  1533947780,
  354530856,
  688349552,
  3973924725,
  1637815568,
  332179504,
  3949051286,
  53804574,
  2852348879,
  3044236432,
  1282449977,
  3583942155,
  3416972820,
  4006381244,
  1617046695,
  2628476075,
  3002303598,
  1686838959,
  431878346,
  2686675385,
  1700445008,
  1080580658,
  1009431731,
  832498133,
  3223435511,
  2605976345,
  2271191193,
  2516031870,
  1648197032,
  4164389018,
  2548247927,
  300782431,
  375919233,
  238389289,
  3353747414,
  2531188641,
  2019080857,
  1475708069,
  455242339,
  2609103871,
  448939670,
  3451063019,
  1395535956,
  2413381860,
  1841049896,
  1491858159,
  885456874,
  4264095073,
  4001119347,
  1565136089,
  3898914787,
  1108368660,
  540939232,
  1173283510,
  2745871338,
  3681308437,
  4207628240,
  3343053890,
  4016749493,
  1699691293,
  1103962373,
  3625875870,
  2256883143,
  3830138730,
  1031889488,
  3479347698,
  1535977030,
  4236805024,
  3251091107,
  2132092099,
  1774941330,
  1199868427,
  1452454533,
  157007616,
  2904115357,
  342012276,
  595725824,
  1480756522,
  206960106,
  497939518,
  591360097,
  863170706,
  2375253569,
  3596610801,
  1814182875,
  2094937945,
  3421402208,
  1082520231,
  3463918190,
  2785509508,
  435703966,
  3908032597,
  1641649973,
  2842273706,
  3305899714,
  1510255612,
  2148256476,
  2655287854,
  3276092548,
  4258621189,
  236887753,
  3681803219,
  274041037,
  1734335097,
  3815195456,
  3317970021,
  1899903192,
  1026095262,
  4050517792,
  356393447,
  2410691914,
  3873677099,
  3682840055,
  3913112168,
  2491498743,
  4132185628,
  2489919796,
  1091903735,
  1979897079,
  3170134830,
  3567386728,
  3557303409,
  857797738,
  1136121015,
  1342202287,
  507115054,
  2535736646,
  337727348,
  3213592640,
  1301675037,
  2528481711,
  1895095763,
  1721773893,
  3216771564,
  62756741,
  2142006736,
  835421444,
  2531993523,
  1442658625,
  3659876326,
  2882144922,
  676362277,
  1392781812,
  170690266,
  3921047035,
  1759253602,
  3611846912,
  1745797284,
  664899054,
  1329594018,
  3901205900,
  3045908486,
  2062866102,
  2865634940,
  3543621612,
  3464012697,
  1080764994,
  553557557,
  3656615353,
  3996768171,
  991055499,
  499776247,
  1265440854,
  648242737,
  3940784050,
  980351604,
  3713745714,
  1749149687,
  3396870395,
  4211799374,
  3640570775,
  1161844396,
  3125318951,
  1431517754,
  545492359,
  4268468663,
  3499529547,
  1437099964,
  2702547544,
  3433638243,
  2581715763,
  2787789398,
  1060185593,
  1593081372,
  2418618748,
  4260947970,
  69676912,
  2159744348,
  86519011,
  2512459080,
  3838209314,
  1220612927,
  3339683548,
  133810670,
  1090789135,
  1078426020,
  1569222167,
  845107691,
  3583754449,
  4072456591,
  1091646820,
  628848692,
  1613405280,
  3757631651,
  526609435,
  236106946,
  48312990,
  2942717905,
  3402727701,
  1797494240,
  859738849,
  992217954,
  4005476642,
  2243076622,
  3870952857,
  3732016268,
  765654824,
  3490871365,
  2511836413,
  1685915746,
  3888969200,
  1414112111,
  2273134842,
  3281911079,
  4080962846,
  172450625,
  2569994100,
  980381355,
  4109958455,
  2819808352,
  2716589560,
  2568741196,
  3681446669,
  3329971472,
  1835478071,
  660984891,
  3704678404,
  4045999559,
  3422617507,
  3040415634,
  1762651403,
  1719377915,
  3470491036,
  2693910283,
  3642056355,
  3138596744,
  1364962596,
  2073328063,
  1983633131,
  926494387,
  3423689081,
  2150032023,
  4096667949,
  1749200295,
  3328846651,
  309677260,
  2016342300,
  1779581495,
  3079819751,
  111262694,
  1274766160,
  443224088,
  298511866,
  1025883608,
  3806446537,
  1145181785,
  168956806,
  3641502830,
  3584813610,
  1689216846,
  3666258015,
  3200248200,
  1692713982,
  2646376535,
  4042768518,
  1618508792,
  1610833997,
  3523052358,
  4130873264,
  2001055236,
  3610705100,
  2202168115,
  4028541809,
  2961195399,
  1006657119,
  2006996926,
  3186142756,
  1430667929,
  3210227297,
  1314452623,
  4074634658,
  4101304120,
  2273951170,
  1399257539,
  3367210612,
  3027628629,
  1190975929,
  2062231137,
  2333990788,
  2221543033,
  2438960610,
  1181637006,
  548689776,
  2362791313,
  3372408396,
  3104550113,
  3145860560,
  296247880,
  1970579870,
  3078560182,
  3769228297,
  1714227617,
  3291629107,
  3898220290,
  166772364,
  1251581989,
  493813264,
  448347421,
  195405023,
  2709975567,
  677966185,
  3703036547,
  1463355134,
  2715995803,
  1338867538,
  1343315457,
  2802222074,
  2684532164,
  233230375,
  2599980071,
  2000651841,
  3277868038,
  1638401717,
  4028070440,
  3237316320,
  6314154,
  819756386,
  300326615,
  590932579,
  1405279636,
  3267499572,
  3150704214,
  2428286686,
  3959192993,
  3461946742,
  1862657033,
  1266418056,
  963775037,
  2089974820,
  2263052895,
  1917689273,
  448879540,
  3550394620,
  3981727096,
  150775221,
  3627908307,
  1303187396,
  508620638,
  2975983352,
  2726630617,
  1817252668,
  1876281319,
  1457606340,
  908771278,
  3720792119,
  3617206836,
  2455994898,
  1729034894,
  1080033504,
  976866871,
  3556439503,
  2881648439,
  1522871579,
  1555064734,
  1336096578,
  3548522304,
  2579274686,
  3574697629,
  3205460757,
  3593280638,
  3338716283,
  3079412587,
  564236357,
  2993598910,
  1781952180,
  1464380207,
  3163844217,
  3332601554,
  1699332808,
  1393555694,
  1183702653,
  3581086237,
  1288719814,
  691649499,
  2847557200,
  2895455976,
  3193889540,
  2717570544,
  1781354906,
  1676643554,
  2592534050,
  3230253752,
  1126444790,
  2770207658,
  2633158820,
  2210423226,
  2615765581,
  2414155088,
  3127139286,
  673620729,
  2805611233,
  1269405062,
  4015350505,
  3341807571,
  4149409754,
  1057255273,
  2012875353,
  2162469141,
  2276492801,
  2601117357,
  993977747,
  3918593370,
  2654263191,
  753973209,
  36408145,
  2530585658,
  25011837,
  3520020182,
  2088578344,
  530523599,
  2918365339,
  1524020338,
  1518925132,
  3760827505,
  3759777254,
  1202760957,
  3985898139,
  3906192525,
  674977740,
  4174734889,
  2031300136,
  2019492241,
  3983892565,
  4153806404,
  3822280332,
  352677332,
  2297720250,
  60907813,
  90501309,
  3286998549,
  1016092578,
  2535922412,
  2839152426,
  457141659,
  509813237,
  4120667899,
  652014361,
  1966332200,
  2975202805,
  55981186,
  2327461051,
  676427537,
  3255491064,
  2882294119,
  3433927263,
  1307055953,
  942726286,
  933058658,
  2468411793,
  3933900994,
  4215176142,
  1361170020,
  2001714738,
  2830558078,
  3274259782,
  1222529897,
  1679025792,
  2729314320,
  3714953764,
  1770335741,
  151462246,
  3013232138,
  1682292957,
  1483529935,
  471910574,
  1539241949,
  458788160,
  3436315007,
  1807016891,
  3718408830,
  978976581,
  1043663428,
  3165965781,
  1927990952,
  4200891579,
  2372276910,
  3208408903,
  3533431907,
  1412390302,
  2931980059,
  4132332400,
  1947078029,
  3881505623,
  4168226417,
  2941484381,
  1077988104,
  1320477388,
  886195818,
  18198404,
  3786409e3,
  2509781533,
  112762804,
  3463356488,
  1866414978,
  891333506,
  18488651,
  661792760,
  1628790961,
  3885187036,
  3141171499,
  876946877,
  2693282273,
  1372485963,
  791857591,
  2686433993,
  3759982718,
  3167212022,
  3472953795,
  2716379847,
  445679433,
  3561995674,
  3504004811,
  3574258232,
  54117162,
  3331405415,
  2381918588,
  3769707343,
  4154350007,
  1140177722,
  4074052095,
  668550556,
  3214352940,
  367459370,
  261225585,
  2610173221,
  4209349473,
  3468074219,
  3265815641,
  314222801,
  3066103646,
  3808782860,
  282218597,
  3406013506,
  3773591054,
  379116347,
  1285071038,
  846784868,
  2669647154,
  3771962079,
  3550491691,
  2305946142,
  453669953,
  1268987020,
  3317592352,
  3279303384,
  3744833421,
  2610507566,
  3859509063,
  266596637,
  3847019092,
  517658769,
  3462560207,
  3443424879,
  370717030,
  4247526661,
  2224018117,
  4143653529,
  4112773975,
  2788324899,
  2477274417,
  1456262402,
  2901442914,
  1517677493,
  1846949527,
  2295493580,
  3734397586,
  2176403920,
  1280348187,
  1908823572,
  3871786941,
  846861322,
  1172426758,
  3287448474,
  3383383037,
  1655181056,
  3139813346,
  901632758,
  1897031941,
  2986607138,
  3066810236,
  3447102507,
  1393639104,
  373351379,
  950779232,
  625454576,
  3124240540,
  4148612726,
  2007998917,
  544563296,
  2244738638,
  2330496472,
  2058025392,
  1291430526,
  424198748,
  50039436,
  29584100,
  3605783033,
  2429876329,
  2791104160,
  1057563949,
  3255363231,
  3075367218,
  3463963227,
  1469046755,
  985887462
];
var C_ORIG = [
  1332899944,
  1700884034,
  1701343084,
  1684370003,
  1668446532,
  1869963892
];
function _encipher(lr, off, P, S) {
  var n, l = lr[off], r = lr[off + 1];
  l ^= P[0];
  n = S[l >>> 24];
  n += S[256 | l >> 16 & 255];
  n ^= S[512 | l >> 8 & 255];
  n += S[768 | l & 255];
  r ^= n ^ P[1];
  n = S[r >>> 24];
  n += S[256 | r >> 16 & 255];
  n ^= S[512 | r >> 8 & 255];
  n += S[768 | r & 255];
  l ^= n ^ P[2];
  n = S[l >>> 24];
  n += S[256 | l >> 16 & 255];
  n ^= S[512 | l >> 8 & 255];
  n += S[768 | l & 255];
  r ^= n ^ P[3];
  n = S[r >>> 24];
  n += S[256 | r >> 16 & 255];
  n ^= S[512 | r >> 8 & 255];
  n += S[768 | r & 255];
  l ^= n ^ P[4];
  n = S[l >>> 24];
  n += S[256 | l >> 16 & 255];
  n ^= S[512 | l >> 8 & 255];
  n += S[768 | l & 255];
  r ^= n ^ P[5];
  n = S[r >>> 24];
  n += S[256 | r >> 16 & 255];
  n ^= S[512 | r >> 8 & 255];
  n += S[768 | r & 255];
  l ^= n ^ P[6];
  n = S[l >>> 24];
  n += S[256 | l >> 16 & 255];
  n ^= S[512 | l >> 8 & 255];
  n += S[768 | l & 255];
  r ^= n ^ P[7];
  n = S[r >>> 24];
  n += S[256 | r >> 16 & 255];
  n ^= S[512 | r >> 8 & 255];
  n += S[768 | r & 255];
  l ^= n ^ P[8];
  n = S[l >>> 24];
  n += S[256 | l >> 16 & 255];
  n ^= S[512 | l >> 8 & 255];
  n += S[768 | l & 255];
  r ^= n ^ P[9];
  n = S[r >>> 24];
  n += S[256 | r >> 16 & 255];
  n ^= S[512 | r >> 8 & 255];
  n += S[768 | r & 255];
  l ^= n ^ P[10];
  n = S[l >>> 24];
  n += S[256 | l >> 16 & 255];
  n ^= S[512 | l >> 8 & 255];
  n += S[768 | l & 255];
  r ^= n ^ P[11];
  n = S[r >>> 24];
  n += S[256 | r >> 16 & 255];
  n ^= S[512 | r >> 8 & 255];
  n += S[768 | r & 255];
  l ^= n ^ P[12];
  n = S[l >>> 24];
  n += S[256 | l >> 16 & 255];
  n ^= S[512 | l >> 8 & 255];
  n += S[768 | l & 255];
  r ^= n ^ P[13];
  n = S[r >>> 24];
  n += S[256 | r >> 16 & 255];
  n ^= S[512 | r >> 8 & 255];
  n += S[768 | r & 255];
  l ^= n ^ P[14];
  n = S[l >>> 24];
  n += S[256 | l >> 16 & 255];
  n ^= S[512 | l >> 8 & 255];
  n += S[768 | l & 255];
  r ^= n ^ P[15];
  n = S[r >>> 24];
  n += S[256 | r >> 16 & 255];
  n ^= S[512 | r >> 8 & 255];
  n += S[768 | r & 255];
  l ^= n ^ P[16];
  lr[off] = r ^ P[BLOWFISH_NUM_ROUNDS + 1];
  lr[off + 1] = l;
  return lr;
}
function _streamtoword(data, offp) {
  for (var i = 0, word = 0; i < 4; ++i)
    word = word << 8 | data[offp] & 255, offp = (offp + 1) % data.length;
  return { key: word, offp };
}
function _key(key, P, S) {
  var offset = 0, lr = [0, 0], plen = P.length, slen = S.length, sw;
  for (var i = 0; i < plen; i++)
    sw = _streamtoword(key, offset), offset = sw.offp, P[i] = P[i] ^ sw.key;
  for (i = 0; i < plen; i += 2)
    lr = _encipher(lr, 0, P, S), P[i] = lr[0], P[i + 1] = lr[1];
  for (i = 0; i < slen; i += 2)
    lr = _encipher(lr, 0, P, S), S[i] = lr[0], S[i + 1] = lr[1];
}
function _ekskey(data, key, P, S) {
  var offp = 0, lr = [0, 0], plen = P.length, slen = S.length, sw;
  for (var i = 0; i < plen; i++)
    sw = _streamtoword(key, offp), offp = sw.offp, P[i] = P[i] ^ sw.key;
  offp = 0;
  for (i = 0; i < plen; i += 2)
    sw = _streamtoword(data, offp), offp = sw.offp, lr[0] ^= sw.key, sw = _streamtoword(data, offp), offp = sw.offp, lr[1] ^= sw.key, lr = _encipher(lr, 0, P, S), P[i] = lr[0], P[i + 1] = lr[1];
  for (i = 0; i < slen; i += 2)
    sw = _streamtoword(data, offp), offp = sw.offp, lr[0] ^= sw.key, sw = _streamtoword(data, offp), offp = sw.offp, lr[1] ^= sw.key, lr = _encipher(lr, 0, P, S), S[i] = lr[0], S[i + 1] = lr[1];
}
function _crypt(b, salt, rounds, callback, progressCallback) {
  var cdata = C_ORIG.slice(), clen = cdata.length, err;
  if (rounds < 4 || rounds > 31) {
    err = Error("Illegal number of rounds (4-31): " + rounds);
    if (callback) {
      nextTick(callback.bind(this, err));
      return;
    } else throw err;
  }
  if (salt.length !== BCRYPT_SALT_LEN) {
    err = Error(
      "Illegal salt length: " + salt.length + " != " + BCRYPT_SALT_LEN
    );
    if (callback) {
      nextTick(callback.bind(this, err));
      return;
    } else throw err;
  }
  rounds = 1 << rounds >>> 0;
  var P, S, i = 0, j;
  if (typeof Int32Array === "function") {
    P = new Int32Array(P_ORIG);
    S = new Int32Array(S_ORIG);
  } else {
    P = P_ORIG.slice();
    S = S_ORIG.slice();
  }
  _ekskey(salt, b, P, S);
  function next() {
    if (progressCallback) progressCallback(i / rounds);
    if (i < rounds) {
      var start = Date.now();
      for (; i < rounds; ) {
        i = i + 1;
        _key(b, P, S);
        _key(salt, P, S);
        if (Date.now() - start > MAX_EXECUTION_TIME) break;
      }
    } else {
      for (i = 0; i < 64; i++)
        for (j = 0; j < clen >> 1; j++) _encipher(cdata, j << 1, P, S);
      var ret = [];
      for (i = 0; i < clen; i++)
        ret.push((cdata[i] >> 24 & 255) >>> 0), ret.push((cdata[i] >> 16 & 255) >>> 0), ret.push((cdata[i] >> 8 & 255) >>> 0), ret.push((cdata[i] & 255) >>> 0);
      if (callback) {
        callback(null, ret);
        return;
      } else return ret;
    }
    if (callback) nextTick(next);
  }
  if (typeof callback !== "undefined") {
    next();
  } else {
    var res;
    while (true) if (typeof (res = next()) !== "undefined") return res || [];
  }
}
function _hash(password, salt, callback, progressCallback) {
  var err;
  if (typeof password !== "string" || typeof salt !== "string") {
    err = Error("Invalid string / salt: Not a string");
    if (callback) {
      nextTick(callback.bind(this, err));
      return;
    } else throw err;
  }
  var minor, offset;
  if (salt.charAt(0) !== "$" || salt.charAt(1) !== "2") {
    err = Error("Invalid salt version: " + salt.substring(0, 2));
    if (callback) {
      nextTick(callback.bind(this, err));
      return;
    } else throw err;
  }
  if (salt.charAt(2) === "$") minor = String.fromCharCode(0), offset = 3;
  else {
    minor = salt.charAt(2);
    if (minor !== "a" && minor !== "b" && minor !== "y" || salt.charAt(3) !== "$") {
      err = Error("Invalid salt revision: " + salt.substring(2, 4));
      if (callback) {
        nextTick(callback.bind(this, err));
        return;
      } else throw err;
    }
    offset = 4;
  }
  if (salt.charAt(offset + 2) > "$") {
    err = Error("Missing salt rounds");
    if (callback) {
      nextTick(callback.bind(this, err));
      return;
    } else throw err;
  }
  var r1 = parseInt(salt.substring(offset, offset + 1), 10) * 10, r2 = parseInt(salt.substring(offset + 1, offset + 2), 10), rounds = r1 + r2, real_salt = salt.substring(offset + 3, offset + 25);
  password += minor >= "a" ? "\0" : "";
  var passwordb = utf8Array(password), saltb = base64_decode(real_salt, BCRYPT_SALT_LEN);
  function finish(bytes) {
    var res = [];
    res.push("$2");
    if (minor >= "a") res.push(minor);
    res.push("$");
    if (rounds < 10) res.push("0");
    res.push(rounds.toString());
    res.push("$");
    res.push(base64_encode(saltb, saltb.length));
    res.push(base64_encode(bytes, C_ORIG.length * 4 - 1));
    return res.join("");
  }
  if (typeof callback == "undefined")
    return finish(_crypt(passwordb, saltb, rounds));
  else {
    _crypt(
      passwordb,
      saltb,
      rounds,
      function(err2, bytes) {
        if (err2) callback(err2, null);
        else callback(null, finish(bytes));
      },
      progressCallback
    );
  }
}
function encodeBase642(bytes, length) {
  return base64_encode(bytes, length);
}
function decodeBase642(string, length) {
  return base64_decode(string, length);
}
var bcryptjs_default = {
  setRandomFallback,
  genSaltSync,
  genSalt,
  hashSync,
  hash,
  compareSync,
  compare,
  getRounds,
  getSalt,
  truncates,
  encodeBase64: encodeBase642,
  decodeBase64: decodeBase642
};

// src/worker/index.ts
var app = new Hono3();
app.use("*", cors({
  origin: "*",
  allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowHeaders: ["Content-Type", "Authorization"]
}));
var normalizePipelineStage = (value) => {
  const stage = String(value ?? "").trim().toUpperCase().replace(/[\s-]+/g, "_");
  if (stage === "TECH") return "TECHNICAL_DISCUSSION";
  const allowedStages = /* @__PURE__ */ new Set([
    "COLD",
    "LEAD",
    "MEETING",
    "SAMPLE",
    "TECHNICAL_DISCUSSION",
    "NEGOTIATION",
    "ORDER",
    "CLOSED"
  ]);
  return allowedStages.has(stage) ? stage : "COLD";
};
var formatDMY = (d = /* @__PURE__ */ new Date()) => {
  return d.toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata" });
};
var parseToDMY = (val) => {
  if (!val) return "";
  if (typeof val !== "string") {
    if (val instanceof Date) return formatDMY(val);
    val = String(val);
  }
  val = val.trim();
  if (!val) return "";
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(val)) {
    return val;
  }
  if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(val)) {
    const parts = val.split("/");
    return `${parts[0].padStart(2, "0")}/${parts[1].padStart(2, "0")}/${parts[2]}`;
  }
  const d = new Date(val);
  if (!isNaN(d.getTime())) {
    return d.toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata" });
  }
  return val;
};
var addDaysToDMY = (days, base = /* @__PURE__ */ new Date()) => {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return formatDMY(d);
};
var authMiddleware = async (c, next) => {
  const authHeader = c.req.header("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return c.json({ error: "Access token is missing" }, 401);
  }
  const token = authHeader.substring(7);
  try {
    const payload = await verify2(token, c.env.JWT_SECRET || "piramal-crm-super-secret-key-2026", "HS256");
    c.set("user", payload);
    await next();
  } catch (err) {
    const isExpired = err.message?.includes("expired");
    return c.json({
      error: isExpired ? "JWT Error: TokenExpiredError: jwt expired" : `JWT Verification Error: ${err.message}`,
      expired: isExpired
    }, 401);
  }
};
var authorizeRoles = (...roles) => {
  return async (c, next) => {
    const user = c.get("user");
    if (!user || !roles.includes(user.role)) {
      return c.json({ error: "Access denied. Insufficient permissions." }, 403);
    }
    await next();
  };
};
async function getSubordinates(db, currentUserId, currentUserName) {
  const { results: allUsers } = await db.prepare("SELECT id, name, manager_id FROM Login").all();
  const subIds = /* @__PURE__ */ new Set();
  const subNames = /* @__PURE__ */ new Set();
  const queue = [];
  if (currentUserId) queue.push(currentUserId.toLowerCase());
  if (currentUserName && currentUserName.toLowerCase() !== currentUserId.toLowerCase()) {
    queue.push(currentUserName.toLowerCase());
  }
  const visited = /* @__PURE__ */ new Set();
  while (queue.length > 0) {
    const mgr = queue.shift();
    if (visited.has(mgr)) continue;
    visited.add(mgr);
    allUsers.forEach((u) => {
      const uMgr = String(u.manager_id || "").toLowerCase().trim();
      if (uMgr === mgr) {
        const uId = String(u.id || "").toLowerCase().trim();
        const uName = String(u.name || "").toLowerCase().trim();
        if (uId && !subIds.has(uId)) {
          subIds.add(uId);
          queue.push(uId);
        }
        if (uName && !subNames.has(uName)) {
          subNames.add(uName);
          queue.push(uName);
        }
      }
    });
  }
  return { subIds, subNames };
}
app.get("/api/health", (c) => {
  return c.json({ status: "ok", timestamp: (/* @__PURE__ */ new Date()).toISOString(), platform: "cloudflare-d1" });
});
app.post("/api/auth/login", async (c) => {
  try {
    const { email, password } = await c.req.json();
    if (!email || !password) {
      return c.json({ error: "Email and password are required" }, 400);
    }
    const searchIdentifier = email.toLowerCase().trim();
    const user = await c.env.DB.prepare(`
      SELECT * FROM Login 
      WHERE LOWER(email) = ? OR LOWER(id) = ?
    `).bind(searchIdentifier, searchIdentifier).first();
    if (!user) {
      return c.json({ error: "User not found" }, 401);
    }
    const isMatch = user.password.startsWith("$2a$") || user.password.startsWith("$2b$") ? await bcryptjs_default.compare(password, user.password) : user.password === password;
    if (!isMatch) {
      return c.json({ error: "Invalid password" }, 401);
    }
    const payload = {
      id: user.id,
      email: user.email,
      role: (user.role || "SALES").toUpperCase(),
      name: user.name,
      employee_id: user.id,
      senior_sales_id: user.crm || "",
      profile_url: user.profile_url || "",
      exp: Math.floor(Date.now() / 1e3) + 8 * 60 * 60
    };
    const token = await sign2(payload, c.env.JWT_SECRET || "piramal-crm-super-secret-key-2026", "HS256");
    await c.env.DB.prepare("UPDATE Login SET last_login = datetime('now', 'localtime') WHERE id = ?").bind(user.id).run();
    return c.json({ token, user: payload });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});
app.post("/api/users/profile", authMiddleware, async (c) => {
  try {
    const { profile_url } = await c.req.json();
    const user = c.get("user");
    await c.env.DB.prepare("UPDATE Login SET profile_url = ?, updated_at = datetime('now', 'localtime') WHERE id = ?").bind(profile_url || "", user.id).run();
    return c.json({ success: true, profile_url });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});
var cachedLeads = null;
var cachedLeadsTimestamp = 0;
var LEADS_CACHE_TTL = 3 * 60 * 1e3;
var cachedAvatars = null;
var cachedAvatarsTimestamp = 0;
var cachedMasterData = null;
var cachedMasterTimestamp = 0;
var MASTER_CACHE_TTL = 30 * 60 * 1e3;
app.get("/api/users/avatars", authMiddleware, async (c) => {
  try {
    const now = Date.now();
    if (cachedAvatars && now - cachedAvatarsTimestamp < MASTER_CACHE_TTL) {
      c.header("Cache-Control", "private, max-age=600");
      return c.json(cachedAvatars);
    }
    const { results } = await c.env.DB.prepare("SELECT name, profile_url FROM Login").all();
    cachedAvatars = results || [];
    cachedAvatarsTimestamp = now;
    c.header("Cache-Control", "private, max-age=600");
    return c.json(cachedAvatars);
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});
app.get("/api/leads", authMiddleware, async (c) => {
  try {
    const user = c.get("user");
    const { role, id, name } = user;
    const forceRefresh = c.req.query("force") === "true";
    const now = Date.now();
    let leads;
    if (!forceRefresh && cachedLeads && now - cachedLeadsTimestamp < LEADS_CACHE_TTL) {
      leads = cachedLeads;
    } else {
      let query = "SELECT * FROM NEW_FMS WHERE (is_deleted = 0 OR is_deleted IS NULL) ORDER BY rowid DESC";
      const { results: allLeads } = await c.env.DB.prepare(query).all();
      leads = allLeads || [];
      for (let i = 0; i < leads.length; i++) {
        const l = leads[i];
        l.company_name = l.party_name;
        l.contact_person = l.person_name;
        l.mobile = l.mobile_no;
        l.email = l.gmail_id;
        l.status = l.stage;
        l.sales_person_name = l.sales_person_name || l.owner_id || "";
        l.sales_person = l.sales_person_name || l.owner_id || "";
        l["Sales Person Name"] = l.sales_person_name || l.owner_id || "";
        l["Party Name"] = l.party_name;
        l["Person Name"] = l.person_name;
        l["Mobile No. "] = l.mobile_no;
        l["Gmail ID"] = l.gmail_id;
        l["Source"] = l.source;
        l["District"] = l.district;
        l["Follow Up date"] = l.followup_date;
        l["MCBs. (KIT) URl"] = l.mcb_kit_url;
        l["Last Remarks"] = l.last_remarks;
        l.timestamp = l.timestamp || l.Timestamp || "";
        l.Timestamp = l.timestamp || l.Timestamp || "";
        l.mcb_requirement = l.mcb_requirement_url || "";
        l.kit_details = l.kit_url || "";
        l.meeting_number = l.meeting_contact_number || "";
        l.meeting_url = l.picture_of_meeting_url || "";
        l.tech_kit_url = l.tech_kit_attachment_url || "";
      }
      cachedLeads = leads;
      cachedLeadsTimestamp = now;
    }
    c.header("Cache-Control", "private, no-cache");
    const etag = `"${cachedLeadsTimestamp}-${role === "ADMIN" || role === "CRM" ? "all" : id}"`;
    c.header("ETag", etag);
    if (c.req.header("if-none-match") === etag && !forceRefresh) {
      return c.body(null, 304);
    }
    if (role === "ADMIN" || role === "CRM") {
      return c.json(leads);
    }
    const { subIds, subNames } = await getSubordinates(c.env.DB, id, name);
    const userId = (id || "").toLowerCase();
    const userName = (name || "").toLowerCase();
    const filtered = leads.filter((l) => {
      const isOwner = (l.owner_id || "").toLowerCase() === userId;
      const isNamedSales = (l.sales_person_name || "").toLowerCase() === userName;
      const isEntryCreator = (l.entry_by_id || "").toLowerCase() === userId;
      const leadOwnerId = (l.owner_id || "").toLowerCase();
      const leadSalesName = (l.sales_person_name || "").toLowerCase();
      const isSubordinateOwner = leadOwnerId && subIds.has(leadOwnerId);
      const isSubordinateSales = leadSalesName && subNames.has(leadSalesName);
      return isOwner || isNamedSales || isEntryCreator || isSubordinateOwner || isSubordinateSales;
    });
    return c.json(filtered);
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});
var handleCreateLead = async (c) => {
  try {
    const leadData = await c.req.json();
    const user = c.get("user");
    const entryUserId = user.employee_id || user.id || "";
    const latestLead = await c.env.DB.prepare(`
      SELECT id FROM NEW_FMS 
      WHERE id LIKE 'RF-26-%' 
      ORDER BY CAST(SUBSTR(id, 7) AS INTEGER) DESC 
      LIMIT 1
    `).first();
    let nextNum = 1;
    if (latestLead && latestLead.id) {
      const match2 = latestLead.id.match(/RF-26-(\d+)/);
      if (match2) {
        nextNum = parseInt(match2[1], 10) + 1;
      }
    }
    let leadId = `RF-26-${String(nextNum).padStart(4, "0")}`;
    const requestedId = String(leadData.Id || leadData.id || "").trim();
    if (requestedId && requestedId.startsWith("RF-26-")) {
      const existing = await c.env.DB.prepare("SELECT id FROM NEW_FMS WHERE id = ?").bind(requestedId).first();
      if (!existing) {
        leadId = requestedId;
      }
    }
    const now = /* @__PURE__ */ new Date();
    const currentTimestamp = formatDMY(now);
    const partyName = leadData["Party Name"] || leadData.party_name || leadData.company_name || "";
    const personName = leadData["Person Name"] || leadData.person_name || leadData.contact_person || "";
    const mobile = leadData["Mobile No. "] || leadData["Mobile No."] || leadData.mobile_no || leadData.mobile || "";
    const email = leadData["Gmail ID"] || leadData.gmail_id || leadData.email || "";
    const address = leadData["Address"] || leadData.address || "";
    const state = leadData["State"] || leadData.state || "";
    const district = leadData["District"] || leadData.district || "";
    const source = leadData["Source"] || leadData.source || "";
    const designation = leadData["Designation"] || leadData.designation || "";
    const stage = normalizePipelineStage(leadData["Pramoted To"] || leadData["Stage"] || leadData.stage || leadData.status || "COLD");
    const salesPerson = leadData["Sales Person Name"] || leadData.sales_person_name || "";
    const ownerId = salesPerson || "SYSTEM_FMS";
    const followupDate = parseToDMY(leadData["Follow Up date"] || leadData.follow_up_date || leadData.followup_date || "");
    const leadStartDate = parseToDMY(leadData["Lead Start date"] || leadData.lead_start_date || "");
    const gstNumber = leadData["Gst Number"] || leadData.gst_number || "";
    const mcbKitUrl = leadData["MCBs. (KIT) URl"] || leadData.mcb_kit_url || "";
    const lastRemarks = leadData["Last Remarks"] || leadData.last_remarks || "";
    const leadPlannedDate = parseToDMY(followupDate || leadData.lead_planned_date || (stage === "LEAD" ? formatDMY(now) : ""));
    await c.env.DB.prepare(`
      INSERT INTO NEW_FMS (
        timestamp, id, party_name, person_name, mobile_no, gmail_id, address, state, district,
        source, designation, stage, sales_person_name, owner_id, entry_by_id,
        followup_date, lead_start_date, gst_number, mcb_kit_url, last_remarks, lead_planned_date,
        is_deleted, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, datetime('now', 'localtime'), datetime('now', 'localtime'))
    `).bind(
      currentTimestamp,
      leadId,
      partyName,
      personName,
      mobile,
      email,
      address,
      state,
      district,
      source,
      designation,
      stage,
      salesPerson,
      ownerId,
      entryUserId,
      followupDate,
      leadStartDate,
      gstNumber,
      mcbKitUrl,
      lastRemarks,
      leadPlannedDate
    ).run();
    const newLeadObj = {
      ...leadData,
      id: leadId,
      Id: leadId,
      party_name: partyName,
      company_name: partyName,
      person_name: personName,
      contact_person: personName,
      mobile_no: mobile,
      mobile,
      gmail_id: email,
      email,
      address,
      state,
      district,
      source,
      stage,
      status: stage,
      sales_person_name: salesPerson,
      owner_id: ownerId,
      followup_date: followupDate,
      lead_planned_date: leadPlannedDate,
      timestamp: currentTimestamp,
      Timestamp: currentTimestamp,
      created_at: (/* @__PURE__ */ new Date()).toISOString(),
      updated_at: (/* @__PURE__ */ new Date()).toISOString(),
      is_deleted: 0
    };
    cachedLeads = null;
    cachedLeadsTimestamp = 0;
    return c.json(newLeadObj, 201);
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
};
app.post("/api/leads", authMiddleware, handleCreateLead);
app.post("/api/leads/entry", authMiddleware, handleCreateLead);
app.patch("/api/leads/:id", authMiddleware, async (c) => {
  try {
    const id = c.req.param("id");
    const updateData = await c.req.json();
    const user = c.get("user");
    const existing = await c.env.DB.prepare("SELECT * FROM NEW_FMS WHERE id = ?").bind(id).first();
    if (!existing) {
      return c.json({ error: "Lead not found" }, 404);
    }
    if (updateData.owner_id && user.role !== "ADMIN" && existing.owner_id !== updateData.owner_id) {
      return c.json({ error: "Only admins can reassign leads." }, 403);
    }
    const now = /* @__PURE__ */ new Date();
    const todayFormatted = formatDMY(now);
    const nextPlannedFormatted = addDaysToDMY(2, now);
    const stagesSeq = [
      "LEAD",
      "MEETING",
      "SAMPLE",
      "TECHNICAL_DISCUSSION",
      "NEGOTIATION",
      "ORDER",
      "CLOSED"
    ];
    const targetStage = updateData.status ? normalizePipelineStage(updateData.status) : updateData.stage ? normalizePipelineStage(updateData.stage) : void 0;
    if (targetStage) {
      const targetIndex = stagesSeq.indexOf(targetStage);
      if (targetStage === "LEAD") {
        if (!existing.lead_planned_date && !updateData.lead_planned_date) {
          updateData.lead_planned_date = todayFormatted;
        }
      }
      if (targetIndex > stagesSeq.indexOf("LEAD")) {
        if (!existing.lead_planned_date && !updateData.lead_planned_date) {
          updateData.lead_planned_date = todayFormatted;
        }
        if (!existing.lead_actual_date && !updateData.lead_actual_date && updateData.custom_status !== "Reschedule" && updateData.lead_status !== "Reschedule") {
          updateData.lead_actual_date = todayFormatted;
        }
      }
      if (targetIndex > stagesSeq.indexOf("MEETING")) {
        if (!existing.meeting_planned_date && !updateData.meeting_planned_date) {
          updateData.meeting_planned_date = updateData.meeting_followup_date || todayFormatted;
        }
        if (!existing.meeting_actual_date && !updateData.meeting_actual_date && updateData.meeting_status !== "Reschedule") {
          updateData.meeting_actual_date = todayFormatted;
        }
      }
      if (targetIndex > stagesSeq.indexOf("SAMPLE")) {
        if (!existing.sample_planned_date && !updateData.sample_planned_date) {
          updateData.sample_planned_date = todayFormatted;
        }
        if (!existing.sample_actual_date && !updateData.sample_actual_date && updateData.sample_status !== "Reschedule") {
          updateData.sample_actual_date = todayFormatted;
        }
      }
      if (targetIndex > stagesSeq.indexOf("TECHNICAL_DISCUSSION")) {
        if (!existing.tech_planned_date && !updateData.tech_planned_date) {
          updateData.tech_planned_date = todayFormatted;
        }
        if (!existing.tech_actual_date && !updateData.tech_actual_date && updateData.tech_status !== "Reschedule") {
          updateData.tech_actual_date = todayFormatted;
        }
      }
      if (targetIndex > stagesSeq.indexOf("NEGOTIATION")) {
        if (!existing.negotiation_planned_date && !updateData.negotiation_planned_date) {
          updateData.negotiation_planned_date = todayFormatted;
        }
        if (!existing.negotiation_actual_date && !updateData.negotiation_actual_date && updateData.negotiation_status !== "Reschedule") {
          updateData.negotiation_actual_date = todayFormatted;
        }
      }
      if (targetIndex > stagesSeq.indexOf("ORDER") || targetStage === "ORDER" && (updateData.order_status === "Recieved" || updateData.order_status === "Received")) {
        if (!existing.order_planned_date && !updateData.order_planned_date) {
          updateData.order_planned_date = todayFormatted;
        }
        if (!existing.order_actual_date && !updateData.order_actual_date && updateData.order_status !== "Reschedule") {
          updateData.order_actual_date = todayFormatted;
        }
      }
      if (targetStage === "MEETING") {
        if (!existing.meeting_planned_date && !updateData.meeting_planned_date) {
          updateData.meeting_planned_date = updateData.meeting_followup_date || nextPlannedFormatted;
        }
      } else if (targetStage === "SAMPLE") {
        if (!existing.sample_planned_date && !updateData.sample_planned_date) {
          updateData.sample_planned_date = nextPlannedFormatted;
        }
      } else if (targetStage === "TECHNICAL_DISCUSSION") {
        if (!existing.tech_planned_date && !updateData.tech_planned_date) {
          updateData.tech_planned_date = nextPlannedFormatted;
        }
      } else if (targetStage === "NEGOTIATION") {
        if (!existing.negotiation_planned_date && !updateData.negotiation_planned_date) {
          updateData.negotiation_planned_date = nextPlannedFormatted;
        }
      } else if (targetStage === "ORDER") {
        if (!existing.order_planned_date && !updateData.order_planned_date) {
          updateData.order_planned_date = nextPlannedFormatted;
        }
      } else if (targetStage === "CLOSED") {
        if (!existing.closed_at && !updateData.closed_at) {
          updateData.closed_at = todayFormatted;
        }
      }
    }
    const fieldsToUpdate = [];
    const values = [];
    const fieldMap = {
      party_name: updateData.company_name || updateData["Party Name"],
      person_name: updateData.contact_person || updateData["Person Name"],
      mobile_no: updateData.mobile || updateData["Mobile No. "] || updateData["Mobile No."],
      gmail_id: updateData.email || updateData["Gmail ID"],
      address: updateData.address || updateData["Address"],
      state: updateData.state || updateData["State"],
      district: updateData.district || updateData["District"],
      source: updateData.source || updateData["Source"],
      designation: updateData.designation || updateData["Designation"],
      stage: updateData.status ? normalizePipelineStage(updateData.status) : void 0,
      sales_person_name: updateData.sales_person_name || updateData["Sales Person Name"],
      owner_id: updateData.owner_id,
      followup_date: updateData.followup_date || updateData["Follow Up date"] || updateData.follow_up_date ? parseToDMY(updateData.followup_date || updateData["Follow Up date"] || updateData.follow_up_date) : void 0,
      last_remarks: updateData.last_remarks || updateData["Last Remarks"],
      mcb_kit_url: updateData.mcb_kit_url || updateData["MCBs. (KIT) URl"],
      // Lead stage
      lead_planned_date: updateData.lead_planned_date || updateData.followup_date || updateData["Follow Up date"] || updateData.follow_up_date ? parseToDMY(updateData.lead_planned_date || updateData.followup_date || updateData["Follow Up date"] || updateData.follow_up_date) : void 0,
      lead_actual_date: updateData.lead_actual_date ? parseToDMY(updateData.lead_actual_date) : void 0,
      lead_status: updateData.lead_status || updateData.custom_status,
      product_details: updateData.product_details,
      mcb_requirement_url: updateData.mcb_requirement_url ?? updateData.mcb_requirement ?? updateData["MCB according to requirement. Url"] ?? updateData["MCB according to requirement."],
      pain_points: updateData.pain_points,
      kit_url: updateData.kit_url ?? updateData.kit_details ?? updateData["Kit details"],
      meeting_followup_date: updateData.meeting_followup_date ? parseToDMY(updateData.meeting_followup_date) : void 0,
      // Meeting stage
      meeting_planned_date: updateData.meeting_planned_date ? parseToDMY(updateData.meeting_planned_date) : void 0,
      meeting_actual_date: updateData.meeting_actual_date ? parseToDMY(updateData.meeting_actual_date) : void 0,
      meeting_status: updateData.meeting_status,
      reschedule_date: updateData.reschedule_date ? parseToDMY(updateData.reschedule_date) : void 0,
      discussion_points: updateData.discussion_points,
      meeting_person_name: updateData.meeting_person_name,
      meeting_contact_number: updateData.meeting_contact_number ?? updateData.meeting_number,
      bullet_point_remarks: updateData.bullet_point_remarks,
      picture_of_meeting_url: updateData.picture_of_meeting_url ?? updateData.meeting_url,
      // Tech stage
      tech_planned_date: updateData.tech_planned_date ? parseToDMY(updateData.tech_planned_date) : void 0,
      tech_actual_date: updateData.tech_actual_date ? parseToDMY(updateData.tech_actual_date) : void 0,
      tech_status: updateData.tech_status,
      tech_kit_attachment_url: updateData.tech_kit_attachment_url ?? updateData.tech_kit_url,
      // Sample stage
      sample_planned_date: updateData.sample_planned_date ? parseToDMY(updateData.sample_planned_date) : void 0,
      sample_actual_date: updateData.sample_actual_date ? parseToDMY(updateData.sample_actual_date) : void 0,
      sample_status: updateData.sample_status,
      sample_product_name: updateData.sample_product_name,
      sample_qty: updateData.sample_qty,
      sample_dispatch_date: updateData.sample_dispatch_date ? parseToDMY(updateData.sample_dispatch_date) : void 0,
      sample_remark: updateData.sample_remark,
      sample_attachment: updateData.sample_attachment,
      // Negotiation stage
      negotiation_planned_date: updateData.negotiation_planned_date ? parseToDMY(updateData.negotiation_planned_date) : void 0,
      negotiation_actual_date: updateData.negotiation_actual_date ? parseToDMY(updateData.negotiation_actual_date) : void 0,
      negotiation_status: updateData.negotiation_status,
      quotation_url: updateData.quotation_url,
      unit: updateData.unit,
      final_price: updateData.final_price,
      quantity: updateData.quantity,
      payment_terms: updateData.payment_terms,
      delivery_schedule: updateData.delivery_schedule,
      party_type: updateData.party_type,
      negotiation_remark: updateData.negotiation_remark,
      negotiation_kit_url: updateData.negotiation_kit_url,
      // Order stage
      order_planned_date: updateData.order_planned_date ? parseToDMY(updateData.order_planned_date) : void 0,
      order_actual_date: updateData.order_actual_date ? parseToDMY(updateData.order_actual_date) : void 0,
      order_copy_url: updateData.order_copy_url,
      delivery_in: updateData.delivery_in,
      unloading: updateData.unloading,
      motor_pump_requirement: updateData.motor_pump_requirement,
      transport: updateData.transport,
      order_remark: updateData.order_remark,
      order_attachment_url: updateData.order_attachment_url,
      order_status: updateData.order_status,
      // Closed stage
      closed_at: updateData.closed_at ? parseToDMY(updateData.closed_at) : void 0,
      close_reason: updateData.close_reason,
      close_remark: updateData.close_remark
    };
    for (const [col, val] of Object.entries(fieldMap)) {
      if (val !== void 0 && val !== null) {
        fieldsToUpdate.push(`${col} = ?`);
        values.push(val);
      }
    }
    if (fieldsToUpdate.length > 0) {
      fieldsToUpdate.push("updated_at = datetime('now', 'localtime')");
      values.push(id);
      const query = `UPDATE NEW_FMS SET ${fieldsToUpdate.join(", ")} WHERE id = ?`;
      await c.env.DB.prepare(query).bind(...values).run();
    }
    const isRescheduleAction = updateData.meeting_status === "Reschedule" || updateData.tech_status === "Reschedule" || updateData.negotiation_status === "Reschedule" || updateData.order_status === "Reschedule" || updateData.custom_status === "Reschedule" || updateData.lead_status === "Reschedule" || updateData.status === "Reschedule" || updateData.reschedule_date && updateData.reschedule_date !== existing.reschedule_date;
    if (isRescheduleAction) {
      const nowFormatted = formatDMY(/* @__PURE__ */ new Date());
      const rDate = parseToDMY(updateData.reschedule_date || updateData.meeting_followup_date || updateData.followup_date || existing.reschedule_date || "");
      const rRemark = updateData.reschedule_remark || updateData.bullet_point_remarks || updateData.discussion_points || updateData.custom_status || updateData.last_remarks || updateData.notes || "Rescheduled";
      const rStage = targetStage || existing.stage || "MEETING";
      const rSales = updateData.sales_person_name || existing.sales_person_name || user.name || "";
      await c.env.DB.prepare(`
        INSERT INTO Reschedule (id, timestamp, lead_id, party_name, reschedule_date, remark, stage, sales_person)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        `RS-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        nowFormatted,
        id,
        updateData.company_name || existing.party_name || "",
        rDate,
        rRemark,
        rStage,
        rSales
      ).run();
      try {
        const tomorrowFormatted = addDaysToDMY(1, now);
        if (rDate && rDate === tomorrowFormatted) {
          const leadMobile = updateData.mobile || updateData["Mobile No. "] || existing.mobile_no || "";
          const contactPerson = updateData.contact_person || updateData["Person Name"] || existing.person_name || "";
          const partyName = updateData.company_name || updateData["Party Name"] || existing.party_name || "";
          c.executionCtx.waitUntil(triggerRescheduleWhatsappNotification(c.env, {
            lead_id: id,
            party_name: partyName,
            contact_person: contactPerson,
            mobile: leadMobile,
            stage: rStage,
            reschedule_date: rDate,
            remarks: rRemark,
            sales_person: rSales
          }));
        }
      } catch (waErr) {
        console.error("Failed to dispatch WhatsApp notification job:", waErr.message);
      }
    } else {
      const isMeetingScheduleAction = targetStage === "MEETING" && existing.stage !== "MEETING" || updateData.status === "MEETING" && existing.stage !== "MEETING" || updateData.meeting_planned_date && updateData.meeting_planned_date !== existing.meeting_planned_date;
      if (isMeetingScheduleAction) {
        try {
          const leadMobile = updateData.mobile || updateData["Mobile No. "] || existing.mobile_no || "";
          const contactPerson = updateData.contact_person || updateData["Person Name"] || existing.person_name || "";
          const partyName = updateData.company_name || updateData["Party Name"] || existing.party_name || "";
          const address = updateData.address || updateData["Address"] || existing.address || "";
          const mDate = parseToDMY(updateData.meeting_planned_date || updateData.meeting_followup_date || "Today");
          const rSales = updateData.sales_person_name || existing.sales_person_name || user.name || "";
          c.executionCtx.waitUntil(triggerMeetingScheduledWhatsappNotification(c.env, {
            lead_id: id,
            party_name: partyName,
            contact_person: contactPerson,
            mobile: leadMobile,
            address,
            meeting_date: mDate,
            sales_person: rSales
          }));
        } catch (mErr) {
          console.error("Failed to dispatch meeting WhatsApp notification:", mErr.message);
        }
      }
    }
    if (Array.isArray(updateData.tech_products) && updateData.tech_products.length > 0) {
      for (const prod of updateData.tech_products) {
        await c.env.DB.prepare(`
          INSERT INTO Product_Negotiation (
            id, timestamp, lead_id, party_name, product_name, density, gcv, flash_point, moisture,
            carbon_content, sulphur, remarks, sediment, kit_attachment_url, tech_status
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).bind(
          `PN-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          (/* @__PURE__ */ new Date()).toLocaleDateString("en-GB"),
          id,
          updateData.company_name || existing.party_name,
          prod.product_name || "",
          prod.density || "",
          prod.gcv || "",
          prod.flash_point || "",
          prod.moisture || "",
          prod.carbon_content || "",
          prod.sulphur || "",
          prod.remarks || "",
          prod.sediment || "",
          updateData.tech_kit_url || "",
          updateData.tech_status || ""
        ).run();
      }
    }
    const updatedLeadData = {
      ...existing,
      ...updateData,
      id,
      company_name: updateData.company_name || existing.party_name,
      contact_person: updateData.contact_person || existing.person_name,
      mobile: updateData.mobile || existing.mobile_no,
      email: updateData.email || existing.gmail_id,
      status: targetStage || existing.stage,
      stage: targetStage || existing.stage,
      lead_planned_date: updateData.lead_planned_date ?? existing.lead_planned_date,
      lead_actual_date: updateData.lead_actual_date ?? existing.lead_actual_date,
      meeting_planned_date: updateData.meeting_planned_date ?? existing.meeting_planned_date,
      meeting_actual_date: updateData.meeting_actual_date ?? existing.meeting_actual_date,
      sample_planned_date: updateData.sample_planned_date ?? existing.sample_planned_date,
      sample_actual_date: updateData.sample_actual_date ?? existing.sample_actual_date,
      tech_planned_date: updateData.tech_planned_date ?? existing.tech_planned_date,
      tech_actual_date: updateData.tech_actual_date ?? existing.tech_actual_date,
      negotiation_planned_date: updateData.negotiation_planned_date ?? existing.negotiation_planned_date,
      negotiation_actual_date: updateData.negotiation_actual_date ?? existing.negotiation_actual_date,
      order_planned_date: updateData.order_planned_date ?? existing.order_planned_date,
      order_actual_date: updateData.order_actual_date ?? existing.order_actual_date,
      closed_at: updateData.closed_at ?? existing.closed_at
    };
    cachedLeads = null;
    cachedLeadsTimestamp = 0;
    return c.json(updatedLeadData);
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});
app.delete("/api/leads/:id", authMiddleware, authorizeRoles("ADMIN", "CRM"), async (c) => {
  try {
    const id = c.req.param("id");
    const user = c.get("user");
    const lead = await c.env.DB.prepare("SELECT * FROM NEW_FMS WHERE id = ?").bind(id).first();
    if (!lead) return c.json({ error: "Lead not found" }, 404);
    await c.env.DB.prepare(`
      INSERT OR REPLACE INTO Deleted (id, delete_marker, entry_by_id, deleted_by, deleted_at, party_name, person_name, mobile_no, owner, status, source, sheet)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'NEW_FMS')
    `).bind(
      id,
      id,
      user.id,
      user.name || user.id,
      formatDMY(/* @__PURE__ */ new Date()) + " " + (/* @__PURE__ */ new Date()).toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata" }),
      lead.party_name || "",
      lead.person_name || "",
      lead.mobile_no || "",
      lead.owner_id || "",
      lead.stage || "",
      lead.source || ""
    ).run();
    await c.env.DB.prepare("UPDATE NEW_FMS SET is_deleted = 1, updated_at = datetime('now', 'localtime') WHERE id = ?").bind(id).run();
    cachedLeads = null;
    cachedLeadsTimestamp = 0;
    return c.json({ success: true });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});
app.post("/api/leads/:id/revert-stage", authMiddleware, authorizeRoles("ADMIN"), async (c) => {
  try {
    const id = c.req.param("id");
    const lead = await c.env.DB.prepare("SELECT * FROM NEW_FMS WHERE id = ?").bind(id).first();
    if (!lead) return c.json({ error: "Lead not found" }, 404);
    const stageUpper = String(lead.stage || "").toUpperCase();
    const fieldsToClear = [];
    let revertedToStage = "LEAD";
    let deleteProductNegotiations = false;
    const clearLead = () => {
      fieldsToClear.push(
        "lead_actual_date = ''",
        "lead_status = ''",
        "product_details = ''",
        "mcb_requirement_url = ''",
        "pain_points = ''",
        "kit_url = ''",
        "meeting_followup_date = ''"
      );
    };
    const clearMeeting = (clearPlanned = true) => {
      if (clearPlanned) fieldsToClear.push("meeting_planned_date = ''");
      fieldsToClear.push(
        "meeting_actual_date = ''",
        "meeting_status = ''",
        "discussion_points = ''",
        "meeting_person_name = ''",
        "meeting_contact_number = ''",
        "bullet_point_remarks = ''",
        "picture_of_meeting_url = ''"
      );
    };
    const clearSample = (clearPlanned = true) => {
      if (clearPlanned) fieldsToClear.push("sample_planned_date = ''");
      fieldsToClear.push(
        "sample_actual_date = ''",
        "sample_status = ''",
        "sample_product_name = ''",
        "sample_qty = ''",
        "sample_dispatch_date = ''",
        "sample_remark = ''",
        "sample_attachment = ''"
      );
    };
    const clearTech = (clearPlanned = true) => {
      if (clearPlanned) fieldsToClear.push("tech_planned_date = ''");
      fieldsToClear.push(
        "tech_actual_date = ''",
        "tech_status = ''",
        "tech_kit_attachment_url = ''",
        "tech_kit_url = ''",
        "tech_product = ''",
        "tech_density = ''",
        "tech_gcv = ''",
        "tech_flash_point = ''",
        "tech_moisture = ''",
        "tech_carbon_content = ''",
        "tech_sulphur = ''",
        "tech_remarks = ''",
        "tech_sediment = ''"
      );
      deleteProductNegotiations = true;
    };
    const clearNegotiation = (clearPlanned = true) => {
      if (clearPlanned) fieldsToClear.push("negotiation_planned_date = ''");
      fieldsToClear.push(
        "negotiation_actual_date = ''",
        "negotiation_status = ''",
        "quotation_url = ''",
        "unit = ''",
        "final_price = ''",
        "quantity = ''",
        "payment_terms = ''",
        "delivery_schedule = ''",
        "party_type = ''",
        "negotiation_remark = ''",
        "negotiation_kit_url = ''"
      );
    };
    const clearOrder = (clearPlanned = true) => {
      if (clearPlanned) fieldsToClear.push("order_planned_date = ''");
      fieldsToClear.push(
        "order_actual_date = ''",
        "order_copy_url = ''",
        "delivery_in = ''",
        "unloading = ''",
        "motor_pump_requirement = ''",
        "transport = ''",
        "order_remark = ''",
        "order_attachment_url = ''",
        "order_status = ''"
      );
    };
    if (lead.closed_at || stageUpper === "CLOSED") {
      fieldsToClear.push("closed_at = ''", "close_reason = ''", "close_remark = ''");
      if (lead.order_planned_date) {
        clearOrder(false);
        revertedToStage = "ORDER";
      } else if (lead.negotiation_planned_date) {
        clearNegotiation(false);
        revertedToStage = "NEGOTIATION";
      } else if (lead.tech_planned_date) {
        clearTech(false);
        revertedToStage = "TECHNICAL_DISCUSSION";
      } else if (lead.sample_planned_date) {
        clearSample(false);
        revertedToStage = "SAMPLE";
      } else if (lead.meeting_planned_date) {
        clearMeeting(false);
        revertedToStage = "MEETING";
      } else {
        clearLead();
        revertedToStage = "LEAD";
      }
    } else if (lead.order_planned_date) {
      if (lead.order_actual_date) {
        clearOrder(false);
        revertedToStage = "ORDER";
      } else {
        clearOrder(true);
        clearNegotiation(false);
        revertedToStage = "NEGOTIATION";
      }
    } else if (lead.negotiation_planned_date) {
      clearNegotiation(true);
      clearTech(false);
      revertedToStage = "TECHNICAL_DISCUSSION";
    } else if (lead.tech_planned_date) {
      clearTech(true);
      clearSample(false);
      revertedToStage = "SAMPLE";
    } else if (lead.sample_planned_date) {
      clearSample(true);
      clearMeeting(false);
      revertedToStage = "MEETING";
    } else if (lead.meeting_planned_date) {
      clearMeeting(true);
      clearLead();
      revertedToStage = "LEAD";
    } else {
      return c.json({ error: "Lead is already at the first stage (LEAD)" }, 400);
    }
    fieldsToClear.push("reschedule_date = ''");
    if (deleteProductNegotiations) {
      await c.env.DB.prepare("DELETE FROM Product_Negotiation WHERE lead_id = ?").bind(id).run();
    }
    await c.env.DB.prepare(
      `UPDATE NEW_FMS SET stage = ?, ${fieldsToClear.join(", ")}, updated_at = datetime('now', 'localtime') WHERE id = ?`
    ).bind(revertedToStage, id).run();
    cachedLeads = null;
    cachedLeadsTimestamp = 0;
    return c.json({ success: true, id, stage: revertedToStage });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});
app.get("/api/history/:leadId", authMiddleware, async (c) => {
  try {
    const leadId = c.req.param("leadId");
    const { results } = await c.env.DB.prepare(`
      SELECT * FROM Reschedule WHERE lead_id = ? ORDER BY created_at DESC
    `).bind(leadId).all();
    return c.json(results);
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});
app.get("/api/leads/:id/tech-products", authMiddleware, async (c) => {
  try {
    const id = c.req.param("id");
    const leadRow = await c.env.DB.prepare(`
      SELECT party_name, tech_product, tech_density, tech_gcv, tech_flash_point, tech_moisture,
             tech_carbon_content, tech_sulphur, tech_remarks, tech_sediment, tech_kit_attachment_url,
             tech_kit_url, product_details, product
      FROM NEW_FMS WHERE id = ?
    `).bind(id).first();
    const partyName = leadRow?.party_name || "";
    const { results } = await c.env.DB.prepare(`
      SELECT * FROM Product_Negotiation 
      WHERE (lead_id = ? AND lead_id != '') 
         OR (party_name = ? AND party_name != '')
      ORDER BY rowid DESC
    `).bind(id, partyName).all();
    if (results && results.length > 0) {
      return c.json(results);
    }
    if (leadRow && (leadRow.tech_product || leadRow.tech_density || leadRow.tech_gcv || leadRow.product_details || leadRow.product)) {
      return c.json([{
        product_name: leadRow.tech_product || leadRow.product_details || leadRow.product || "",
        density: leadRow.tech_density || "",
        gcv: leadRow.tech_gcv || "",
        flash_point: leadRow.tech_flash_point || "",
        moisture: leadRow.tech_moisture || "",
        carbon_content: leadRow.tech_carbon_content || "",
        sulphur: leadRow.tech_sulphur || "",
        remarks: leadRow.tech_remarks || "",
        sediment: leadRow.tech_sediment || "",
        kit_attachment_url: leadRow.tech_kit_url || leadRow.tech_kit_attachment_url || ""
      }]);
    }
    return c.json([]);
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});
app.get("/api/leads/:id/reschedules", authMiddleware, async (c) => {
  try {
    const id = c.req.param("id");
    const { results } = await c.env.DB.prepare(`
      SELECT * FROM Reschedule WHERE lead_id = ? ORDER BY rowid DESC
    `).bind(id).all();
    return c.json(results || []);
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});
app.get("/api/reschedules", authMiddleware, async (c) => {
  try {
    const { results } = await c.env.DB.prepare(`
      SELECT * FROM Reschedule ORDER BY rowid DESC LIMIT 100
    `).all();
    return c.json(results || []);
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});
app.get("/api/followups/:leadId", authMiddleware, async (c) => {
  try {
    const leadId = c.req.param("leadId");
    const { results } = await c.env.DB.prepare(`
      SELECT * FROM Followups WHERE lead_id = ? ORDER BY created_at DESC
    `).bind(leadId).all();
    return c.json(results);
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});
app.post("/api/followups", authMiddleware, async (c) => {
  try {
    const body = await c.req.json();
    const user = c.get("user");
    const followupId = `FL-${Date.now()}`;
    await c.env.DB.prepare(`
      INSERT INTO Followups (id, lead_id, user_id, followup_date, remarks, next_date)
      VALUES (?, ?, ?, ?, ?, ?)
    `).bind(
      followupId,
      body.lead_id,
      user.id,
      body.followup_date || "",
      body.remarks || "",
      body.next_date || ""
    ).run();
    return c.json({ success: true, id: followupId, ...body }, 201);
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});
app.get("/api/users", authMiddleware, authorizeRoles("ADMIN", "CRM"), async (c) => {
  try {
    const { results } = await c.env.DB.prepare(`
      SELECT id, name, email, role, manager_id, crm, profile_url, mobile, last_login, created_at
      FROM Login ORDER BY name ASC
    `).all();
    return c.json(results);
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});
app.post("/api/users", authMiddleware, authorizeRoles("ADMIN", "CRM"), async (c) => {
  try {
    const { password, ...userData } = await c.req.json();
    const hashedPassword = await bcryptjs_default.hash(password || "123456", 10);
    const userId = userData.employee_id || userData.id || `USER-${Date.now()}`;
    await c.env.DB.prepare(`
      INSERT INTO Login (id, name, email, password, role, manager_id, crm, profile_url, mobile)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      userId,
      userData.name,
      userData.email.toLowerCase(),
      hashedPassword,
      userData.role || "SALES",
      userData.manager_id || "",
      userData.crm || "",
      userData.profile_url || "",
      userData.mobile || ""
    ).run();
    return c.json({ id: userId, ...userData }, 201);
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});
app.put("/api/users/:id", authMiddleware, authorizeRoles("ADMIN", "CRM"), async (c) => {
  try {
    const id = c.req.param("id");
    const { password, ...userData } = await c.req.json();
    if (password && password.trim() !== "") {
      const hashedPassword = await bcryptjs_default.hash(password, 10);
      await c.env.DB.prepare(`
        UPDATE Login SET name = ?, email = ?, role = ?, password = ?, mobile = ?, updated_at = datetime('now', 'localtime')
        WHERE id = ?
      `).bind(userData.name, userData.email.toLowerCase(), userData.role, hashedPassword, userData.mobile || "", id).run();
    } else {
      await c.env.DB.prepare(`
        UPDATE Login SET name = ?, email = ?, role = ?, mobile = ?, updated_at = datetime('now', 'localtime')
        WHERE id = ?
      `).bind(userData.name, userData.email.toLowerCase(), userData.role, userData.mobile || "", id).run();
    }
    return c.json({ success: true });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});
app.post("/api/users/send-whatsapp", authMiddleware, authorizeRoles("ADMIN", "CRM"), async (c) => {
  try {
    const { userId, mobile, message } = await c.req.json();
    if (!mobile || !message) {
      return c.json({ error: "Mobile number and message content are required" }, 400);
    }
    const row = await c.env.DB.prepare(`
      SELECT value FROM System_Settings WHERE key = 'maytapi_config'
    `).first();
    if (!row?.value) {
      return c.json({ error: "WhatsApp (Maytapi) is not configured in Settings" }, 400);
    }
    const config = JSON.parse(row.value);
    if (!config?.product_id || !config?.phone_id || !config?.api_token) {
      return c.json({ error: "Maytapi Product ID, Phone ID or API Token missing in Settings" }, 400);
    }
    let targetUserName = "User";
    if (userId) {
      const u = await c.env.DB.prepare("SELECT name FROM Login WHERE id = ?").bind(userId).first();
      if (u?.name) targetUserName = u.name;
    }
    const result = await sendMaytapiMessage(c.env, mobile, message, config);
    try {
      const nowTimestamp = (/* @__PURE__ */ new Date()).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
      await c.env.DB.prepare(`
        INSERT INTO WhatsApp_Logs (
          id, mobile, timestamp, lead_id, party_name, reschedule_date, remark,
          stage, sales_person, approved_link, send_file, schedule, status, response_payload
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        `WL-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        mobile,
        nowTimestamp,
        userId || "DIRECT-USER",
        targetUserName,
        "Today",
        "Direct Staff Message from User Management",
        "DIRECT_STAFF",
        c.get("user")?.name || "Admin",
        "",
        "",
        "Immediate",
        result.success ? "SENT" : "FAILED",
        JSON.stringify(result.data || result.error || {})
      ).run();
    } catch (e) {
      console.error("Direct WhatsApp log write failed:", e.message);
    }
    if (!result.success) {
      return c.json({ error: result.error || "Failed to send WhatsApp message via Maytapi" }, 400);
    }
    return c.json({ success: true, result: result.data });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});
app.delete("/api/users/:id", authMiddleware, authorizeRoles("ADMIN", "CRM"), async (c) => {
  try {
    const id = c.req.param("id");
    await c.env.DB.prepare("DELETE FROM Login WHERE id = ?").bind(id).run();
    return c.json({ success: true });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});
app.get("/api/stats", authMiddleware, async (c) => {
  try {
    const user = c.get("user");
    let allLeads;
    if (cachedLeads && Date.now() - cachedLeadsTimestamp < LEADS_CACHE_TTL) {
      allLeads = cachedLeads;
    } else {
      const { results } = await c.env.DB.prepare("SELECT * FROM NEW_FMS WHERE (is_deleted = 0 OR is_deleted IS NULL)").all();
      allLeads = results || [];
    }
    let filtered = allLeads;
    if (user.role !== "ADMIN" && user.role !== "CRM") {
      const { subIds, subNames } = await getSubordinates(c.env.DB, user.id, user.name);
      const userId = user.id.toLowerCase();
      const userName = user.name.toLowerCase();
      filtered = allLeads.filter((l) => {
        const isOwner = (l.owner_id || "").toLowerCase() === userId;
        const isNamedSales = (l.sales_person_name || "").toLowerCase() === userName;
        const isEntryCreator = (l.entry_by_id || "").toLowerCase() === userId;
        const isSubOwner = l.owner_id && subIds.has(l.owner_id.toLowerCase());
        const isSubSales = l.sales_person_name && subNames.has(l.sales_person_name.toLowerCase());
        return isOwner || isNamedSales || isEntryCreator || isSubOwner || isSubSales;
      });
    }
    const stats = {
      totalLeads: filtered.length,
      activeLeads: filtered.filter((l) => l.stage !== "CLOSED" && l.stage !== "ORDER").length,
      closedLeads: filtered.filter((l) => l.stage === "CLOSED").length,
      convertedOrders: filtered.filter((l) => l.stage === "ORDER").length
    };
    return c.json(stats);
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});
app.get("/api/master-data", authMiddleware, async (c) => {
  try {
    const now = Date.now();
    if (cachedMasterData && cachedMasterData.length > 0 && now - cachedMasterTimestamp < MASTER_CACHE_TTL) {
      return c.json(cachedMasterData);
    }
    const { results } = await c.env.DB.prepare("SELECT * FROM Master").all();
    const mapped = (results || []).map((row) => ({
      ...row,
      "Source": row.source || "",
      "Notice": row.notice || "",
      "Product details.": row.product_details || "",
      "Product details": row.product_details || "",
      "Payment Terms": row.payment_terms || "",
      "Party Type classification:": row.party_type_classification || "",
      "Party Type": row.party_type_classification || "",
      "Unit": row.unit || "",
      "Delivery In": row.delivery_in || "",
      "Delivery In:": row.delivery_in || "",
      "Unloading": row.unloading || "",
      "Transport": row.transport || "",
      "Transport:": row.transport || "",
      "Order Status": row.order_status || "",
      "Stage": row.stage || ""
    }));
    cachedMasterData = mapped;
    cachedMasterTimestamp = now;
    return c.json(cachedMasterData);
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});
app.get("/api/notice", authMiddleware, async (c) => {
  try {
    const record = await c.env.DB.prepare("SELECT notice FROM Master WHERE notice != '' LIMIT 1").first();
    return c.json({ notice: record?.notice || "" });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});
app.post("/api/notice", authMiddleware, authorizeRoles("ADMIN", "CRM"), async (c) => {
  try {
    const { notice } = await c.req.json();
    await c.env.DB.prepare(`
      UPDATE Master SET notice = ? WHERE id = (SELECT id FROM Master LIMIT 1)
    `).bind(notice || "").run();
    return c.json({ success: true, notice });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});
app.get("/api/quick-access", async (c) => {
  try {
    const { results } = await c.env.DB.prepare(`
      SELECT id, name, title, url, category, sort_order, created_at 
      FROM Quick_Access 
      ORDER BY sort_order ASC, id ASC
    `).all();
    return c.json(results || []);
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});
app.post("/api/quick-access", authMiddleware, authorizeRoles("ADMIN", "CRM"), async (c) => {
  try {
    const { name, title, url, category, sort_order } = await c.req.json();
    const toolName = name || title;
    if (!toolName || !url) {
      return c.json({ error: "Name and URL are required" }, 400);
    }
    const res = await c.env.DB.prepare(`
      INSERT INTO Quick_Access (name, title, url, category, sort_order)
      VALUES (?, ?, ?, ?, ?)
    `).bind(
      toolName,
      toolName,
      url,
      category || "OTHER",
      Number(sort_order) || 0
    ).run();
    return c.json({ success: true, id: res.meta.last_row_id }, 201);
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});
app.get("/api/todo", authMiddleware, async (c) => {
  try {
    const user = c.get("user");
    let query = "SELECT * FROM To_Do ORDER BY created_at DESC";
    let bindings = [];
    if (user.role !== "ADMIN" && user.role !== "CRM") {
      query = "SELECT * FROM To_Do WHERE LOWER(sales_person_id) = ? ORDER BY created_at DESC";
      bindings = [user.id.toLowerCase()];
    }
    const { results } = await c.env.DB.prepare(query).bind(...bindings).all();
    return c.json(results);
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});
app.post("/api/todo", authMiddleware, async (c) => {
  try {
    const { date, plan } = await c.req.json();
    const user = c.get("user");
    if (!plan || !date) return c.json({ error: "Date and plan required" }, 400);
    const plans = plan.split("\n").map((p) => p.trim()).filter(Boolean);
    const created = [];
    for (let i = 0; i < plans.length; i++) {
      const todoId = `TD-${Date.now()}-${i}`;
      await c.env.DB.prepare(`
        INSERT INTO To_Do (id, date, sales_person_id, sales_person_name, task_plan, status)
        VALUES (?, ?, ?, ?, ?, 'Pending')
      `).bind(todoId, date, user.id, user.name, plans[i]).run();
      created.push({ id: todoId, date, task_plan: plans[i], status: "Pending" });
    }
    return c.json({ success: true, tasks: created }, 201);
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});
app.patch("/api/todo/:id", authMiddleware, async (c) => {
  try {
    const id = c.req.param("id");
    const { status, remarks } = await c.req.json();
    await c.env.DB.prepare(`
      UPDATE To_Do 
      SET status = COALESCE(?, status), remarks = COALESCE(?, remarks), updated_at = datetime('now', 'localtime')
      WHERE id = ?
    `).bind(status || null, remarks || null, id).run();
    return c.json({ success: true, id });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});
app.get("/api/meeting-checklist", authMiddleware, async (c) => {
  try {
    const { results } = await c.env.DB.prepare("SELECT * FROM Meeting_Checklist ORDER BY created_at DESC, id DESC").all();
    const parsed = results.map((r) => {
      let checklist = {};
      try {
        if (r.checklist_json && r.checklist_json !== "{}") {
          checklist = JSON.parse(r.checklist_json);
        }
      } catch (e) {
      }
      if (Object.keys(checklist).length === 0) {
        checklist = {
          "Appointment scheduled through CRM": r.appointment_scheduled === "TRUE",
          "Verify and obtain the client's location from CRM before travel": r.verify_client_location === "TRUE",
          "Inform concerned staff via WhatsApp/Email about the visit": r.inform_staff === "TRUE",
          "Inform Varsha Ma'am one day before for car arrangement": r.car_arrangement === "TRUE",
          "Reach the meeting location on time": r.reach_on_time === "TRUE",
          "Questionnaire Sheet": r.questionnaire_sheet === "TRUE",
          "Gift (as per designation)": r.gift === "TRUE",
          "2 Pens": r.two_pens === "TRUE",
          "Pad/Tablet": r.pad_tablet === "TRUE",
          "Notepad/Sticky Pad": r.notepad_sticky_pad === "TRUE",
          "Visiting Cards": r.visiting_cards === "TRUE",
          "PPPL Badge": r.pppl_badge === "TRUE",
          "Formal Attire": r.formal_attire === "TRUE",
          "Review customer records before meeting": r.review_customer_records === "TRUE",
          "Present company profile/System/Sales Deck": r.present_company_profile === "TRUE",
          "Understand client's process": r.understand_client_process === "TRUE",
          "Discuss usage of our fuel in their process": r.discuss_fuel_usage === "TRUE",
          "Ask for referrals": r.ask_for_referrals === "TRUE",
          "Click photographs": r.click_photographs === "TRUE",
          "Request testimonial/feedback": r.request_testimonial_feedback === "TRUE",
          "Send thank-you email with photo attachment": r.send_thank_you_email === "TRUE"
        };
      }
      const completedList = Object.keys(checklist).filter((k) => checklist[k]);
      return {
        id: String(r.id),
        rowIndex: r.id,
        date: r.date || "",
        partyName: r.party_name || "",
        checklist,
        completedItems: completedList,
        completedCount: r.completed_count || completedList.length,
        totalCount: r.total_count || 21
      };
    });
    return c.json(parsed);
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});
app.post("/api/meeting-checklist", authMiddleware, async (c) => {
  try {
    const { date, partyName, checklist } = await c.req.json();
    const cl = checklist || {};
    const keys = Object.keys(cl);
    const completed = keys.filter((k) => cl[k]).length;
    await c.env.DB.prepare(`
      INSERT INTO Meeting_Checklist (
        date, party_name,
        appointment_scheduled, verify_client_location, inform_staff, car_arrangement, reach_on_time,
        questionnaire_sheet, gift, two_pens, pad_tablet, notepad_sticky_pad, visiting_cards, pppl_badge,
        formal_attire, review_customer_records, present_company_profile, understand_client_process,
        discuss_fuel_usage, ask_for_referrals, click_photographs, request_testimonial_feedback, send_thank_you_email,
        checklist_json, completed_count, total_count
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      date || "",
      partyName || "",
      cl["Appointment scheduled through CRM"] ? "TRUE" : "FALSE",
      cl["Verify and obtain the client's location from CRM before travel"] ? "TRUE" : "FALSE",
      cl["Inform concerned staff via WhatsApp/Email about the visit"] ? "TRUE" : "FALSE",
      cl["Inform Varsha Ma'am one day before for car arrangement"] ? "TRUE" : "FALSE",
      cl["Reach the meeting location on time"] ? "TRUE" : "FALSE",
      cl["Questionnaire Sheet"] ? "TRUE" : "FALSE",
      cl["Gift (as per designation)"] ? "TRUE" : "FALSE",
      cl["2 Pens"] ? "TRUE" : "FALSE",
      cl["Pad/Tablet"] ? "TRUE" : "FALSE",
      cl["Notepad/Sticky Pad"] ? "TRUE" : "FALSE",
      cl["Visiting Cards"] ? "TRUE" : "FALSE",
      cl["PPPL Badge"] ? "TRUE" : "FALSE",
      cl["Formal Attire"] ? "TRUE" : "FALSE",
      cl["Review customer records before meeting"] ? "TRUE" : "FALSE",
      cl["Present company profile/System/Sales Deck"] ? "TRUE" : "FALSE",
      cl["Understand client's process"] ? "TRUE" : "FALSE",
      cl["Discuss usage of our fuel in their process"] ? "TRUE" : "FALSE",
      cl["Ask for referrals"] ? "TRUE" : "FALSE",
      cl["Click photographs"] ? "TRUE" : "FALSE",
      cl["Request testimonial/feedback"] ? "TRUE" : "FALSE",
      cl["Send thank-you email with photo attachment"] ? "TRUE" : "FALSE",
      JSON.stringify(cl),
      completed,
      keys.length || 21
    ).run();
    return c.json({ success: true }, 201);
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});
app.get("/api/meeting-checklist/party-names", authMiddleware, async (c) => {
  try {
    const { results } = await c.env.DB.prepare(`
      SELECT DISTINCT party_name as name, sales_person_name as salesPerson 
      FROM NEW_FMS 
      WHERE party_name != '' AND is_deleted = 0
      ORDER BY party_name ASC
    `).all();
    return c.json(results);
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});
app.patch("/api/meeting-checklist/:id", authMiddleware, async (c) => {
  try {
    const id = c.req.param("id");
    const { checklist } = await c.req.json();
    const cl = checklist || {};
    const keys = Object.keys(cl);
    const completed = keys.filter((k) => cl[k]).length;
    await c.env.DB.prepare(`
      UPDATE Meeting_Checklist SET
        appointment_scheduled = ?,
        verify_client_location = ?,
        inform_staff = ?,
        car_arrangement = ?,
        reach_on_time = ?,
        questionnaire_sheet = ?,
        gift = ?,
        two_pens = ?,
        pad_tablet = ?,
        notepad_sticky_pad = ?,
        visiting_cards = ?,
        pppl_badge = ?,
        formal_attire = ?,
        review_customer_records = ?,
        present_company_profile = ?,
        understand_client_process = ?,
        discuss_fuel_usage = ?,
        ask_for_referrals = ?,
        click_photographs = ?,
        request_testimonial_feedback = ?,
        send_thank_you_email = ?,
        checklist_json = ?,
        completed_count = ?,
        total_count = ?,
        updated_at = datetime('now', 'localtime')
      WHERE id = ?
    `).bind(
      cl["Appointment scheduled through CRM"] ? "TRUE" : "FALSE",
      cl["Verify and obtain the client's location from CRM before travel"] ? "TRUE" : "FALSE",
      cl["Inform concerned staff via WhatsApp/Email about the visit"] ? "TRUE" : "FALSE",
      cl["Inform Varsha Ma'am one day before for car arrangement"] ? "TRUE" : "FALSE",
      cl["Reach the meeting location on time"] ? "TRUE" : "FALSE",
      cl["Questionnaire Sheet"] ? "TRUE" : "FALSE",
      cl["Gift (as per designation)"] ? "TRUE" : "FALSE",
      cl["2 Pens"] ? "TRUE" : "FALSE",
      cl["Pad/Tablet"] ? "TRUE" : "FALSE",
      cl["Notepad/Sticky Pad"] ? "TRUE" : "FALSE",
      cl["Visiting Cards"] ? "TRUE" : "FALSE",
      cl["PPPL Badge"] ? "TRUE" : "FALSE",
      cl["Formal Attire"] ? "TRUE" : "FALSE",
      cl["Review customer records before meeting"] ? "TRUE" : "FALSE",
      cl["Present company profile/System/Sales Deck"] ? "TRUE" : "FALSE",
      cl["Understand client's process"] ? "TRUE" : "FALSE",
      cl["Discuss usage of our fuel in their process"] ? "TRUE" : "FALSE",
      cl["Ask for referrals"] ? "TRUE" : "FALSE",
      cl["Click photographs"] ? "TRUE" : "FALSE",
      cl["Request testimonial/feedback"] ? "TRUE" : "FALSE",
      cl["Send thank-you email with photo attachment"] ? "TRUE" : "FALSE",
      JSON.stringify(cl),
      completed,
      keys.length || 21,
      id
    ).run();
    return c.json({ success: true });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});
app.post("/api/upload", authMiddleware, async (c) => {
  try {
    const body = await c.req.parseBody();
    const file = body["file"];
    if (!file) {
      return c.json({ error: "No file uploaded" }, 400);
    }
    const cloudName = c.env.CLOUDINARY_CLOUD_NAME;
    const uploadPreset = c.env.CLOUDINARY_UPLOAD_PRESET || "crm_preset";
    if (cloudName) {
      try {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("upload_preset", uploadPreset);
        const cloudinaryUrl = `https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`;
        const res = await fetch(cloudinaryUrl, {
          method: "POST",
          body: formData
        });
        if (!res.ok) {
          const errText = await res.text();
          console.error("Cloudinary upload error:", errText);
          throw new Error(`Cloudinary upload failed: ${res.statusText}`);
        }
        const data = await res.json();
        return c.json({
          id: data.public_id || `cloud-${Date.now()}`,
          name: file.name,
          webViewLink: data.secure_url || data.url,
          url: data.secure_url || data.url
        });
      } catch (cloudErr) {
        console.error("Cloudinary attempt failed, fallback to drive:", cloudErr.message);
      }
    }
    return c.json({ error: "File upload destination (Cloudinary / Drive) not configured" }, 500);
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});
async function sendMaytapiMessage(env, toNumber, text, config) {
  try {
    if (!config?.product_id || !config?.phone_id || !config?.api_token) {
      return { success: false, error: "Maytapi credentials missing" };
    }
    let cleanPhone = String(toNumber || "").replace(/\D/g, "");
    if (!cleanPhone || cleanPhone.length < 10) {
      return { success: false, error: "Invalid phone number format" };
    }
    if (cleanPhone.length === 10) {
      cleanPhone = "91" + cleanPhone;
    }
    const url = `https://api.maytapi.com/api/${config.product_id}/${config.phone_id}/sendMessage`;
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-maytapi-key": config.api_token
      },
      body: JSON.stringify({
        to_number: cleanPhone,
        type: "text",
        message: text
      })
    });
    const result = await res.json().catch(() => null);
    if (!res.ok || result && result.success === false) {
      return { success: false, error: result?.message || result?.error || `HTTP ${res.status}` };
    }
    return { success: true, data: result };
  } catch (err) {
    console.error("Failed to send Maytapi WhatsApp message to", toNumber, err);
    return { success: false, error: err.message };
  }
}
async function triggerMeetingScheduledWhatsappNotification(env, params) {
  try {
    const row = await env.DB.prepare(`
      SELECT value FROM System_Settings WHERE key = 'maytapi_config'
    `).first();
    if (!row?.value) return;
    const config = JSON.parse(row.value);
    if (!config?.is_enabled || !config?.product_id || !config?.phone_id || !config?.api_token) return;
    let template = config.meeting_template || `\u{1F514} **MEETING SCHEDULED REMINDER**

Dear **$(Sales Person Name)** \u{1F44B},

This is a friendly reminder that your **scheduled customer meeting** is planned for **Today**.

\u{1F4C5} **Meeting Date:** $(Meeting Date)
\u{1F194} **Lead ID:** $(Id)
\u{1F3E2} **Party Name:** $(Party Name)
\u{1F464} **Contact Person:** $(Person Name)
\u{1F4DE} **Mobile No.:** $(Mobile No. )
\u{1F4CD} **Address:** $(Address)

\u26A1 Please attend the meeting as scheduled and update the meeting outcome in the CRM after completion.

\u{1F64F} **Best Regards,**
\u{1F3E2} **Piramal Petroleum Pvt. Ltd.`;
    const message = template.replace(/\$\(\s*Sales Person Name\s*\)|\$\(\s*Sales Person\s*\)|\$\(\s*sales_person\s*\)|{sales_person}|{salesPerson}/gi, params.sales_person || "").replace(/\$\(\s*Id\s*\)|\$\(\s*Lead ID\s*\)|\$\(\s*lead_id\s*\)|{lead_id}|{id}/gi, params.lead_id || "").replace(/\$\(\s*Party Name\s*\)|\$\(\s*party_name\s*\)|\$\(\s*Company Name\s*\)|{party_name}|{company_name}/gi, params.party_name || "").replace(/\$\(\s*Person Name\s*\)|\$\(\s*Contact Person\s*\)|{contact_person}|{person_name}/gi, params.contact_person || "").replace(/\$\(\s*Mobile No\.\s*\)|\$\(\s*Mobile No\s*\)|\$\(\s*Mobile\s*\)|\$\(\s*mobile\s*\)|{mobile}|{phone}/gi, params.mobile || "").replace(/\$\(\s*Address\s*\)|\$\(\s*address\s*\)|{address}/gi, params.address || "-").replace(/\$\(\s*Meeting Date\s*\)|\$\(\s*meeting_date\s*\)|{meeting_date}/gi, params.meeting_date || "Today");
    const numbersToSend = /* @__PURE__ */ new Set();
    if (params.sales_person) {
      const spUser = await env.DB.prepare(`
        SELECT mobile FROM Login 
        WHERE LOWER(name) = ? OR LOWER(id) = ? OR LOWER(email) = ?
      `).bind(params.sales_person.toLowerCase(), params.sales_person.toLowerCase(), params.sales_person.toLowerCase()).first();
      if (spUser?.mobile) {
        numbersToSend.add(spUser.mobile);
      }
    }
    if (Array.isArray(config.extra_recipients)) {
      for (const rec of config.extra_recipients) {
        if (rec.is_enabled && rec.phone) {
          numbersToSend.add(rec.phone);
        }
      }
    }
    const nowTimestamp = (/* @__PURE__ */ new Date()).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
    for (const num of numbersToSend) {
      const sendRes = await sendMaytapiMessage(env, num, message, config);
      try {
        const logId = `WL-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
        const logStatus = sendRes.success ? "SENT" : "FAILED";
        const responseJson = JSON.stringify(sendRes.data || sendRes.error || {});
        await env.DB.prepare(`
          INSERT INTO WhatsApp_Logs (
            id, mobile, timestamp, lead_id, party_name, reschedule_date, remark,
            stage, sales_person, approved_link, send_file, schedule, status, response_payload
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).bind(
          logId,
          num,
          nowTimestamp,
          params.lead_id || "",
          params.party_name || "",
          params.meeting_date || "Today",
          "Meeting Scheduled Notification",
          "MEETING",
          params.sales_person || "",
          "",
          "",
          "Immediate",
          logStatus,
          responseJson
        ).run();
      } catch (logErr) {
        console.error("Failed to write meeting WhatsApp log:", logErr.message);
      }
    }
  } catch (err) {
    console.error("Error in triggerMeetingScheduledWhatsappNotification:", err);
  }
}
async function triggerRescheduleWhatsappNotification(env, params) {
  try {
    const row = await env.DB.prepare(`
      SELECT value FROM System_Settings WHERE key = 'maytapi_config'
    `).first();
    if (!row?.value) return;
    const config = JSON.parse(row.value);
    if (!config?.is_enabled || !config?.product_id || !config?.phone_id || !config?.api_token) return;
    let template = config.reschedule_template || `\u{1F514} RESCHEDULED FOLLOW-UP REMINDER

Dear $(Sales Person) \u{1F44B},

This is a reminder that the follow-up date for the below lead is scheduled for **$(Reschedule Date)**.

\u{1F194} Lead ID: $(Id)
\u{1F3E2} Party Name: $(Party Name)
\u{1F4C5} Reschedule Date: $(Reschedule Date)
\u{1F4CD} Current Stage: $(Stage)
\u{1F4DD} Remark: $(Remark)

\u26A1 Please contact the customer and update the latest status in the CRM.

\u{1F64F} Best Regards,
\u{1F3E2} Piramal Petroleum Pvt. Ltd.`;
    const message = template.replace(/\$\(\s*Sales Person\s*\)|\$\(\s*sales_person\s*\)|{sales_person}|{salesPerson}/gi, params.sales_person || "").replace(/\$\(\s*Id\s*\)|\$\(\s*Lead ID\s*\)|\$\(\s*lead_id\s*\)|{lead_id}|{id}/gi, params.lead_id || "").replace(/\$\(\s*Party Name\s*\)|\$\(\s*party_name\s*\)|\$\(\s*Company Name\s*\)|{party_name}|{company_name}/gi, params.party_name || "").replace(/\$\(\s*Stage\s*\)|\$\(\s*stage\s*\)|{stage}|{status}/gi, params.stage || "").replace(/\$\(\s*Remark\s*\)|\$\(\s*Remarks\s*\)|\$\(\s*remark\s*\)|\$\(\s*Reason\s*\)|{remarks}|{remark}|{reason}/gi, params.remarks || "").replace(/\$\(\s*Reschedule Date\s*\)|\$\(\s*reschedule_date\s*\)|\$\(\s*Follow Up Date\s*\)|{reschedule_date}|{followup_date}/gi, params.reschedule_date || "Today").replace(/\$\(\s*Person Name\s*\)|\$\(\s*Contact Person\s*\)|{contact_person}|{person_name}/gi, params.contact_person || "").replace(/\$\(\s*Mobile No\s*\)|\$\(\s*Mobile\s*\)|\$\(\s*mobile\s*\)|{mobile}|{phone}/gi, params.mobile || "");
    const numbersToSend = /* @__PURE__ */ new Set();
    if (config.send_to_lead && params.mobile) {
      numbersToSend.add(params.mobile);
    }
    if (config.send_to_sales_person && params.sales_person_phone) {
      numbersToSend.add(params.sales_person_phone);
    }
    if (Array.isArray(config.extra_recipients)) {
      for (const rec of config.extra_recipients) {
        if (rec.is_enabled && rec.phone) {
          numbersToSend.add(rec.phone);
        }
      }
    }
    const nowTimestamp = (/* @__PURE__ */ new Date()).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
    for (const num of numbersToSend) {
      const sendRes = await sendMaytapiMessage(env, num, message, config);
      try {
        const logId = `WL-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
        const logStatus = sendRes.success ? "SENT" : "FAILED";
        const responseJson = JSON.stringify(sendRes.data || sendRes.error || {});
        await env.DB.prepare(`
          INSERT INTO WhatsApp_Logs (
            id, mobile, timestamp, lead_id, party_name, reschedule_date, remark,
            stage, sales_person, approved_link, send_file, schedule, status, response_payload
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).bind(
          logId,
          num,
          nowTimestamp,
          params.lead_id || "",
          params.party_name || "",
          params.reschedule_date || "Today",
          params.remarks || "",
          params.stage || "",
          params.sales_person || "",
          params.approved_link || "",
          params.send_file || "",
          params.schedule || "Immediate",
          logStatus,
          responseJson
        ).run();
      } catch (logErr) {
        console.error("Failed to write to WhatsApp_Logs table:", logErr.message);
      }
    }
  } catch (err) {
    console.error("Error in triggerRescheduleWhatsappNotification:", err);
  }
}
app.get("/api/settings/whatsapp", authMiddleware, async (c) => {
  try {
    const row = await c.env.DB.prepare(`
      SELECT value FROM System_Settings WHERE key = 'maytapi_config'
    `).first();
    if (!row?.value) {
      return c.json({
        is_enabled: false,
        product_id: "",
        phone_id: "",
        api_token: "",
        send_to_lead: true,
        send_to_sales_person: false,
        extra_recipients: [],
        meeting_template: `\u{1F514} **MEETING SCHEDULED REMINDER**

Dear **$(Sales Person Name)** \u{1F44B},

This is a friendly reminder that your **scheduled customer meeting** is planned for **Today**.

\u{1F4C5} **Meeting Date:** $(Meeting Date)
\u{1F194} **Lead ID:** $(Id)
\u{1F3E2} **Party Name:** $(Party Name)
\u{1F464} **Contact Person:** $(Person Name)
\u{1F4DE} **Mobile No.:** $(Mobile No. )
\u{1F4CD} **Address:** $(Address)

\u26A1 Please attend the meeting as scheduled and update the meeting outcome in the CRM after completion.

\u{1F64F} **Best Regards,**
\u{1F3E2} **Piramal Petroleum Pvt. Ltd.`,
        custom_template: `\u{1F514} **ACTION REQUIRED / CRM UPDATE**

Dear $(Sales Person) \u{1F44B},

Lead **$(Id)** - **$(Party Name)** requires your attention in the CRM.

\u{1F4CD} Current Stage: $(Stage)
\u{1F4DD} Status / Remarks: $(Remark)

\u26A1 Please take necessary action and update the CRM records.

\u{1F64F} Best Regards,
\u{1F3E2} Piramal Petroleum Pvt. Ltd.`,
        reschedule_template: `\u{1F514} RESCHEDULED FOLLOW-UP REMINDER

Dear $(Sales Person) \u{1F44B},

This is a reminder that the follow-up date for the below lead is scheduled for **$(Reschedule Date)**.

\u{1F194} Lead ID: $(Id)
\u{1F3E2} Party Name: $(Party Name)
\u{1F4C5} Reschedule Date: $(Reschedule Date)
\u{1F4CD} Current Stage: $(Stage)
\u{1F4DD} Remark: $(Remark)

\u26A1 Please contact the customer and update the latest status in the CRM.

\u{1F64F} Best Regards,
\u{1F3E2} Piramal Petroleum Pvt. Ltd.`
      });
    }
    return c.json(JSON.parse(row.value));
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});
app.post("/api/settings/whatsapp", authMiddleware, authorizeRoles("ADMIN", "CRM"), async (c) => {
  try {
    const body = await c.req.json();
    const jsonStr = JSON.stringify(body);
    await c.env.DB.prepare(`
      INSERT OR REPLACE INTO System_Settings (key, value, updated_at)
      VALUES ('maytapi_config', ?, datetime('now', 'localtime'))
    `).bind(jsonStr).run();
    return c.json({ success: true, message: "WhatsApp configuration saved successfully" });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});
var DEFAULT_PAGE_VISIBILITY = {
  reports: true,
  meetingChecklist: false,
  todoList: false,
  other: true,
  allLeads: true,
  lead: true,
  meeting: true,
  sample: true,
  tech: true,
  negotiation: true,
  order: true,
  closed: true
};
app.get("/api/page-visibility", authMiddleware, async (c) => {
  try {
    const row = await c.env.DB.prepare(
      `SELECT value FROM System_Settings WHERE key = 'page_visibility'`
    ).first();
    if (!row?.value) {
      return c.json(DEFAULT_PAGE_VISIBILITY);
    }
    const parsed = JSON.parse(row.value);
    return c.json({ ...DEFAULT_PAGE_VISIBILITY, ...parsed });
  } catch (err) {
    return c.json(DEFAULT_PAGE_VISIBILITY);
  }
});
app.post("/api/page-visibility", authMiddleware, authorizeRoles("ADMIN"), async (c) => {
  try {
    const body = await c.req.json();
    const merged = { ...DEFAULT_PAGE_VISIBILITY, ...body };
    await c.env.DB.prepare(`
      INSERT OR REPLACE INTO System_Settings (key, value, updated_at)
      VALUES ('page_visibility', ?, datetime('now', 'localtime'))
    `).bind(JSON.stringify(merged)).run();
    return c.json({ success: true, visibility: merged });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});
app.post("/api/settings/whatsapp/test", authMiddleware, authorizeRoles("ADMIN", "CRM"), async (c) => {
  try {
    const { phone, config, message } = await c.req.json();
    if (!phone) {
      return c.json({ error: "Recipient phone number is required" }, 400);
    }
    const testMsg = message || `\u{1F514} *Test Message from Piramal CRM*

Maytapi WhatsApp integration is connected and working successfully! \u{1F389}

_Timestamp: ${(/* @__PURE__ */ new Date()).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}_`;
    const result = await sendMaytapiMessage(c.env, phone, testMsg, config);
    try {
      const nowTimestamp = (/* @__PURE__ */ new Date()).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
      await c.env.DB.prepare(`
        INSERT INTO WhatsApp_Logs (
          id, mobile, timestamp, lead_id, party_name, reschedule_date, remark,
          stage, sales_person, approved_link, send_file, schedule, status, response_payload
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        `WL-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        phone,
        nowTimestamp,
        "TEST-LEAD",
        "Test Party",
        "Today",
        "Manual Test Dispatch",
        "TEST",
        c.get("user")?.name || "Admin",
        "",
        "",
        "Immediate",
        result.success ? "SENT" : "FAILED",
        JSON.stringify(result.data || result.error || {})
      ).run();
    } catch (e) {
      console.error("Test log write failed:", e.message);
    }
    if (!result.success) {
      return c.json({ error: result.error || "Failed to send WhatsApp message via Maytapi" }, 400);
    }
    return c.json({ success: true, result: result.data });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});
async function dispatchDailyScheduledWhatsappReminders(env) {
  try {
    const now = /* @__PURE__ */ new Date();
    const todayFormatted = formatDMY(now);
    const tomorrowFormatted = addDaysToDMY(1, now);
    const settingRow = await env.DB.prepare(`
      SELECT value FROM System_Settings WHERE key = 'maytapi_config'
    `).first();
    if (!settingRow?.value) {
      return { count: 0, message: "Maytapi settings not configured" };
    }
    const config = JSON.parse(settingRow.value);
    if (!config?.is_enabled || !config?.product_id || !config?.phone_id || !config?.api_token) {
      return { count: 0, message: "WhatsApp integration is disabled or incomplete" };
    }
    let rescheduleCount = 0;
    let meetingCount = 0;
    const { results: rescheduleLeads } = await env.DB.prepare(`
      SELECT * FROM NEW_FMS 
      WHERE (reschedule_date = ? OR followup_date = ?)
        AND (is_deleted = 0 OR is_deleted IS NULL)
        AND stage NOT IN ('CLOSED', 'ORDER')
    `).bind(tomorrowFormatted, tomorrowFormatted).all();
    if (Array.isArray(rescheduleLeads)) {
      for (const lead of rescheduleLeads) {
        const alreadySent = await env.DB.prepare(`
          SELECT id FROM WhatsApp_Logs 
          WHERE lead_id = ? AND timestamp LIKE ? AND stage != 'MEETING'
          LIMIT 1
        `).bind(lead.id, `${todayFormatted}%`).first();
        if (!alreadySent) {
          const targetRescheduleDate = lead.reschedule_date || lead.followup_date || tomorrowFormatted;
          await triggerRescheduleWhatsappNotification(env, {
            lead_id: lead.id,
            party_name: lead.party_name || lead.company_name || "",
            contact_person: lead.person_name || lead.contact_person || "",
            mobile: lead.mobile_no || lead.mobile || "",
            stage: lead.stage || "FOLLOW_UP",
            reschedule_date: targetRescheduleDate,
            remarks: lead.last_remarks || lead.bullet_point_remarks || "Rescheduled follow-up scheduled for tomorrow",
            sales_person: lead.sales_person_name || "",
            schedule: "1 Day Before Reminder"
          });
          rescheduleCount++;
        }
      }
    }
    const { results: meetingLeads } = await env.DB.prepare(`
      SELECT * FROM NEW_FMS 
      WHERE (meeting_planned_date = ? OR meeting_followup_date = ?)
        AND (is_deleted = 0 OR is_deleted IS NULL)
        AND stage NOT IN ('CLOSED')
    `).bind(todayFormatted, todayFormatted).all();
    if (Array.isArray(meetingLeads)) {
      for (const lead of meetingLeads) {
        const alreadySent = await env.DB.prepare(`
          SELECT id FROM WhatsApp_Logs 
          WHERE lead_id = ? AND timestamp LIKE ? AND stage = 'MEETING'
          LIMIT 1
        `).bind(lead.id, `${todayFormatted}%`).first();
        if (!alreadySent) {
          await triggerMeetingScheduledWhatsappNotification(env, {
            lead_id: lead.id,
            party_name: lead.party_name || lead.company_name || "",
            contact_person: lead.person_name || lead.contact_person || "",
            mobile: lead.mobile_no || lead.mobile || "",
            address: lead.address || "",
            meeting_date: "Today",
            sales_person: lead.sales_person_name || ""
          });
          meetingCount++;
        }
      }
    }
    return { success: true, rescheduleCount, meetingCount, date: todayFormatted };
  } catch (err) {
    console.error("Error in dispatchDailyScheduledWhatsappReminders:", err);
    return { error: err.message };
  }
}
app.post("/api/whatsapp/dispatch-today-reminders", authMiddleware, authorizeRoles("ADMIN", "CRM"), async (c) => {
  try {
    const result = await dispatchDailyScheduledWhatsappReminders(c.env);
    return c.json(result);
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});
app.get("/api/whatsapp-logs", authMiddleware, async (c) => {
  try {
    const leadId = c.req.query("lead_id");
    let query = `SELECT * FROM WhatsApp_Logs ORDER BY created_at DESC LIMIT 250`;
    let params = [];
    if (leadId) {
      query = `SELECT * FROM WhatsApp_Logs WHERE lead_id = ? ORDER BY created_at DESC LIMIT 100`;
      params = [leadId];
    }
    const { results } = await c.env.DB.prepare(query).bind(...params).all();
    return c.json(results || []);
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});
app.delete("/api/whatsapp-logs/:id", authMiddleware, authorizeRoles("ADMIN", "CRM"), async (c) => {
  try {
    const id = c.req.param("id");
    await c.env.DB.prepare(`DELETE FROM WhatsApp_Logs WHERE id = ?`).bind(id).run();
    return c.json({ success: true });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});
app.all("*", async (c) => {
  if (c.req.path.startsWith("/api/")) {
    return c.json({ error: `Route not found: ${c.req.method} ${c.req.path}` }, 404);
  }
  if (c.env.ASSETS) {
    return c.env.ASSETS.fetch(c.req.raw);
  }
  return c.json({ status: "ok", message: "CRM Worker API is running" });
});
var index_default = {
  fetch: app.fetch,
  async scheduled(event, env, ctx) {
    ctx.waitUntil(dispatchDailyScheduledWhatsappReminders(env));
  }
};
export {
  index_default as default
};
