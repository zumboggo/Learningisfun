/*! animeStudio v0.6.2 at a0548fec54d554c952b9f416a4563aba92d525e0; MIT notices included below. */
//#region ../../../../../../private/tmp/pencil-animestudio-source/packages/core/src/easing.ts
var e = [
	"linear",
	"step",
	"hold",
	"easeIn",
	"easeOut",
	"easeInOut",
	"sineIn",
	"sineOut",
	"sineInOut",
	"backIn",
	"backOut",
	"backInOut",
	"elasticOut",
	"bounceOut"
], t = 1.70158;
function n(e) {
	let t = 7.5625, n = 2.75;
	return e < 1 / n ? t * e * e : e < 2 / n ? t * (e -= 1.5 / n) * e + .75 : e < 2.5 / n ? t * (e -= 2.25 / n) * e + .9375 : t * (e -= 2.625 / n) * e + .984375;
}
var r = {
	linear: (e) => e,
	step: (e) => +(e >= 1),
	hold: (e) => +(e >= 1),
	easeIn: (e) => e * e * e,
	easeOut: (e) => 1 - (1 - e) ** 3,
	easeInOut: (e) => e < .5 ? 4 * e * e * e : 1 - (-2 * e + 2) ** 3 / 2,
	sineIn: (e) => 1 - Math.cos(e * Math.PI / 2),
	sineOut: (e) => Math.sin(e * Math.PI / 2),
	sineInOut: (e) => -(Math.cos(Math.PI * e) - 1) / 2,
	backIn: (e) => 2.70158 * e * e * e - t * e * e,
	backOut: (e) => 1 + 2.70158 * (e - 1) ** 3 + t * (e - 1) ** 2,
	backInOut: (e) => {
		let n = t * 1.525;
		return e < .5 ? (2 * e) ** 2 * (3.5949095 * 2 * e - n) / 2 : ((2 * e - 2) ** 2 * (3.5949095 * (e * 2 - 2) + n) + 2) / 2;
	},
	elasticOut: (e) => {
		if (e === 0 || e === 1) return e;
		let t = 2 * Math.PI / 3;
		return 2 ** (-10 * e) * Math.sin((e * 10 - .75) * t) + 1;
	},
	bounceOut: n
};
function i(e, t, n, r) {
	let i = 3 * e, a = 3 * (n - e) - i, o = 1 - i - a, s = 3 * t, c = 3 * (r - t) - s, l = 1 - s - c, u = (e) => ((o * e + a) * e + i) * e, d = (e) => ((l * e + c) * e + s) * e, f = (e) => (3 * o * e + 2 * a) * e + i;
	return (e) => {
		if (e <= 0) return 0;
		if (e >= 1) return 1;
		let t = e;
		for (let n = 0; n < 8; n++) {
			let n = u(t) - e;
			if (Math.abs(n) < 1e-6) return d(t);
			let r = f(t);
			if (Math.abs(r) < 1e-6) break;
			t -= n / r;
		}
		let n = 0, r = 1;
		t = e;
		for (let i = 0; i < 30; i++) {
			let i = u(t);
			if (Math.abs(i - e) < 1e-6) break;
			i < e ? n = t : r = t, t = (n + r) / 2;
		}
		return d(t);
	};
}
var a = /* @__PURE__ */ new Map();
function o(e = .5, t = 0) {
	let n = Math.min(4, Math.max(.05, e)), r = t, i = n > 1 ? n - Math.sqrt(n * n - 1) : n, a = Math.log(100) / i, o = r * n * a, s;
	if (n < .999999) {
		let e = a * Math.sqrt(1 - n * n), t = (o - n * a) / e;
		s = (r) => Math.exp(-n * a * r) * (-Math.cos(e * r) + t * Math.sin(e * r));
	} else if (n <= 1.000001) {
		let e = o - a;
		s = (t) => (-1 + e * t) * Math.exp(-a * t);
	} else {
		let e = Math.sqrt(n * n - 1), t = -a * (n - e), r = -a * (n + e), i = (o + r) / (t - r), c = -1 - i;
		s = (e) => i * Math.exp(t * e) + c * Math.exp(r * e);
	}
	let c = s(1);
	return (e) => e <= 0 ? 0 : e >= 1 ? 1 : 1 + s(e) - c * e * e * e * e;
}
function s(e) {
	if (e === void 0) return r.linear;
	if (typeof e == "string") return r[e] ?? r.linear;
	if (!Array.isArray(e)) {
		let t = `spring:${e.spring.damping ?? .5},${e.spring.response ?? 0}`, n = a.get(t);
		return n || a.set(t, n = o(e.spring.damping, e.spring.response)), n;
	}
	let t = e.join(","), n = a.get(t);
	return n || (n = i(e[0], e[1], e[2], e[3]), a.set(t, n)), n;
}
//#endregion
//#region ../../../../../../private/tmp/pencil-animestudio-source/packages/core/src/math.ts
var c = Math.PI / 180, l = () => [
	1,
	0,
	0,
	1,
	0,
	0
];
function u(e, t) {
	return [
		e[0] * t[0] + e[2] * t[1],
		e[1] * t[0] + e[3] * t[1],
		e[0] * t[2] + e[2] * t[3],
		e[1] * t[2] + e[3] * t[3],
		e[0] * t[4] + e[2] * t[5] + e[4],
		e[1] * t[4] + e[3] * t[5] + e[5]
	];
}
function d(e) {
	let t = e[0] * e[3] - e[1] * e[2];
	if (Math.abs(t) < 1e-12) return l();
	let n = 1 / t;
	return [
		e[3] * n,
		-e[1] * n,
		-e[2] * n,
		e[0] * n,
		(e[2] * e[5] - e[3] * e[4]) * n,
		(e[1] * e[4] - e[0] * e[5]) * n
	];
}
function f(e, t, n, r = 1, i = 1) {
	let a = n * c, o = Math.cos(a), s = Math.sin(a);
	return [
		o * r,
		s * r,
		-s * i,
		o * i,
		e,
		t
	];
}
function p(e, t) {
	return [e[0] * t[0] + e[2] * t[1] + e[4], e[1] * t[0] + e[3] * t[1] + e[5]];
}
function m(e, t) {
	return [e[0] * t[0] + e[2] * t[1], e[1] * t[0] + e[3] * t[1]];
}
var h = (e) => Math.atan2(e[1], e[0]) / c, g = (e) => Math.hypot(e[0], e[1]), _ = (e, t, n) => e + (t - e) * n, v = (e, t, n) => e < t ? t : e > n ? n : e;
function y(e) {
	let t = e % 360;
	return t > 180 && (t -= 360), t <= -180 && (t += 360), t;
}
var b = (e) => Math.atan2(e[1], e[0]) / c, x = (e, t) => [e[0] - t[0], e[1] - t[1]], S = (e, t) => [e[0] + t[0], e[1] + t[1]], C = (e, t) => [e[0] * t, e[1] * t], w = (e, t) => Math.hypot(e[0] - t[0], e[1] - t[1]);
function T(e) {
	let t = Math.hypot(e[0], e[1]);
	return t === 0 ? [0, 0] : [e[0] / t, e[1] / t];
}
function E(e, t, n) {
	let r = x(n, t), i = r[0] * r[0] + r[1] * r[1];
	if (i === 0) return w(e, t);
	let a = v(((e[0] - t[0]) * r[0] + (e[1] - t[1]) * r[1]) / i, 0, 1);
	return w(e, [t[0] + r[0] * a, t[1] + r[1] * a]);
}
function D(e) {
	let t = 2166136261;
	for (let n = 0; n < e.length; n++) t ^= e.charCodeAt(n), t = Math.imul(t, 16777619);
	return t >>> 0;
}
function O(e) {
	let t = typeof e == "string" ? D(e) : e >>> 0;
	return () => {
		t = t + 1831565813 >>> 0;
		let e = t;
		return e = Math.imul(e ^ e >>> 15, e | 1), e ^= e + Math.imul(e ^ e >>> 7, e | 61), ((e ^ e >>> 14) >>> 0) / 4294967296;
	};
}
function k(e, t) {
	let n = Math.floor(t), r = t - n, i = (t) => O((e ^ Math.imul(t, 668265261)) >>> 0)() * 2 - 1, a = r * r * (3 - 2 * r);
	return _(i(n), i(n + 1), a);
}
var A = (e) => {
	let t = Math.round(e * 1e3) / 1e3;
	return Object.is(t, -0) ? "0" : String(t);
}, j = A;
function M(e) {
	return `matrix(${e.map(A).join(" ")})`;
}
var N = (e) => e[0] === 1 && e[1] === 0 && e[2] === 0 && e[3] === 1 && e[4] === 0 && e[5] === 0;
//#endregion
//#region ../../../../../../private/tmp/pencil-animestudio-source/packages/core/src/keyframes.ts
function ee(e) {
	return Array.isArray(e) ? {
		t: e[0],
		v: e[1],
		ease: e[2]
	} : {
		t: e.t,
		v: e.v,
		ease: e.ease
	};
}
var P = (e) => Array.isArray(e), F = (e) => typeof e == "object" && !!e && !Array.isArray(e), te = (e) => typeof e == "number" ? [e] : P(e) ? [e[0], e[1]] : null;
function ne(e, t) {
	let n = e.length;
	if (n < 2) return;
	let r = e.map((e) => te(e.v)), i = r[0]?.length ?? 0;
	if (!i || r.some((e) => !e || e.length !== i)) return;
	let a = t.loop, o = a !== void 0 && r[0].every((e, t) => Math.abs(e - r[n - 1][t]) < 1e-9) && e[0].t <= 1e-9 && (a.duration === void 0 || e[n - 1].t >= a.duration - 1e-9), s = e.map(() => Array(i).fill(0));
	for (let t = 0; t < i; t++) {
		let i = r.map((e) => e[t]), a = e.map((e) => e.t), c = (t) => e[t].ease === "hold", l = (e) => c(e) ? 0 : (i[e + 1] - i[e]) / Math.max(1e-9, a[e + 1] - a[e]), u = Array(n).fill(0);
		for (let e = 0; e < n; e++) {
			let t, r;
			if (e > 0 ? t = l(e - 1) : o && n > 2 && (t = (i[n - 1] - i[n - 2]) / Math.max(1e-9, a[n - 1] - a[n - 2])), e < n - 1 ? r = l(e) : o && n > 2 && (r = (i[1] - i[0]) / Math.max(1e-9, a[1] - a[0])), e > 0 && c(e - 1) && (t = void 0), t === void 0 || r === void 0 || t * r <= 0) continue;
			u[e] = (t + r) / 2;
			let s = u[e] / t, d = u[e] / r, f = s * s + d * d;
			f > 9 && (u[e] = 3 / Math.sqrt(f) * (t + r) / 2);
		}
		for (let e = 0; e < n; e++) s[e][t] = u[e];
	}
	e.forEach((e, t) => e.m = s[t]);
}
function re(e, t = {}) {
	let n = e.map(ee).sort((e, t) => e.t - t.t);
	return ne(n, t), n;
}
function I(e, t = {}) {
	let n = e.map((e) => ({
		t: e.t,
		v: e.v,
		ease: e.ease
	})).sort((e, t) => e.t - t.t);
	return ne(n, t), n;
}
var L = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
function ie(e) {
	if (!L.test(e)) return null;
	let t = e.length === 4 ? e.slice(1).split("").map((e) => e + e).join("") : e.slice(1);
	return [
		parseInt(t.slice(0, 2), 16),
		parseInt(t.slice(2, 4), 16),
		parseInt(t.slice(4, 6), 16)
	];
}
var ae = (e) => `#${e.map((e) => Math.round(Math.max(0, Math.min(255, e))).toString(16).padStart(2, "0")).join("")}`;
function R(e, t, n) {
	let r = ie(e), i = ie(t);
	return !r || !i ? n >= .5 ? t : e : ae(r.map((e, t) => _(e, i[t], n)));
}
function z(e, t, n) {
	if (typeof e == "number" && typeof t == "number") return _(e, t, n);
	if (typeof e == "string" && typeof t == "string" && L.test(e) && L.test(t)) return n >= 1 ? t : R(e, t, n);
	if (P(e) && P(t)) return [_(e[0], t[0], n), _(e[1], t[1], n)];
	if (typeof e == "number" && P(t)) return [_(e, t[0], n), _(e, t[1], n)];
	if (P(e) && typeof t == "number") return [_(e[0], t, n), _(e[1], t, n)];
	if (F(e) && F(t)) {
		let r = {};
		for (let i of new Set([...Object.keys(e), ...Object.keys(t)])) r[i] = _(e[i] ?? 0, t[i] ?? 0, n);
		return r;
	}
	return n >= 1 ? t : e;
}
function oe(e, t, n, r, i, a) {
	let o = a * a, s = o * a;
	return (2 * s - 3 * o + 1) * e + (s - 2 * o + a) * n * i + (-2 * s + 3 * o) * t + (s - o) * r * i;
}
function se(e, t) {
	let n = e.length;
	if (n === 0) return;
	if (t <= e[0].t) {
		let t = 0;
		for (; t + 1 < n && e[t + 1].t === e[0].t;) t++;
		return e[t].v;
	}
	if (t >= e[n - 1].t) return e[n - 1].v;
	let r = 0, i = n - 1;
	for (; i - r > 1;) {
		let n = r + i >> 1;
		e[n].t <= t ? r = n : i = n;
	}
	let a = e[r], o = e[i], c = o.t - a.t;
	if (c <= 0) return o.v;
	if (a.ease === "hold") return a.v;
	let l = (t - a.t) / c, u = o.ease === "hold" ? void 0 : o.ease;
	if (u === void 0 && a.m && o.m) {
		if (typeof a.v == "number" && typeof o.v == "number") return oe(a.v, o.v, a.m[0], o.m[0], c, l);
		if (P(a.v) && P(o.v)) return [oe(a.v[0], o.v[0], a.m[0], o.m[0], c, l), oe(a.v[1], o.v[1], a.m[1], o.m[1], c, l)];
	}
	let d = u === void 0 ? s("sineInOut")(l) : s(u)(l);
	return z(a.v, o.v, d);
}
//#endregion
//#region ../../../../../../private/tmp/pencil-animestudio-source/packages/core/src/fastmath.ts
function ce(e, t, n) {
	e = Math.abs(e), t = Math.abs(t), n = Math.abs(n);
	let r = 0;
	if (e > r && (r = e), t > r && (r = t), n > r && (r = n), r === Infinity) return Infinity;
	if (e !== e || t !== t || n !== n) return NaN;
	if (r === 0) return 0;
	let i = e / r, a = t / r, o = n / r, s = i * i, c = a * a, l = s + c, u = l - s - c;
	return Math.sqrt(l + (o * o - u)) * r;
}
//#endregion
//#region ../../../../../../private/tmp/pencil-animestudio-source/packages/core/src/field.ts
var le = (e) => Math.round(e * 100) / 100, ue = (e, t, n) => Math.max(t, Math.min(n, e));
function de(e, t, n) {
	let r = t + 2, i = new Float64Array(r * (n + 2)).fill(1);
	for (let a = 0; a < n; a++) for (let n = 0; n < t; n++) i[(a + 1) * r + n + 1] = e[a * t + n];
	let a = (e, t) => ((t + 1) * r + (e + 1)) * 2, o = (e, t) => ((t + 1) * r + (e + 1)) * 2 + 1, s = /* @__PURE__ */ new Map(), c = /* @__PURE__ */ new Map(), l = (e, t, n) => (s.has(e) || s.set(e, [t, n]), e), u = (e, t) => {
		let n = c.get(e);
		n ? n.push(t) : c.set(e, [t]);
		let r = c.get(t);
		r ? r.push(e) : c.set(t, [e]);
	}, d = (e, t) => e === t ? .5 : ue(e / (e - t), 0, 1), f = 0, p = 0, m = 0, h = 0, g = 0, _ = 0, v = (e) => e === 0 ? l(a(f, p), f + d(m, h), p) : e === 1 ? l(o(f + 1, p), f + 1, p + d(h, g)) : e === 2 ? l(a(f, p + 1), f + d(_, g), p + 1) : l(o(f, p), f, p + d(m, _)), y = (e, t) => {
		u(v(e), v(t));
	};
	for (p = -1; p < n; p++) {
		let e = (p + 1) * r;
		for (f = -1; f < t; f++) {
			let t = e + f + 1;
			m = i[t], h = i[t + 1], g = i[t + r + 1], _ = i[t + r];
			let n = m < 0 | (h < 0 ? 2 : 0) | (g < 0 ? 4 : 0) | (_ < 0 ? 8 : 0);
			if (n === 0 || n === 15) continue;
			let a = (m + h + g + _) / 4;
			switch (n) {
				case 1:
				case 14:
					y(3, 0);
					break;
				case 2:
				case 13:
					y(0, 1);
					break;
				case 4:
				case 11:
					y(1, 2);
					break;
				case 8:
				case 7:
					y(2, 3);
					break;
				case 3:
				case 12:
					y(3, 1);
					break;
				case 6:
				case 9:
					y(0, 2);
					break;
				case 5:
					a < 0 ? (y(3, 2), y(0, 1)) : (y(3, 0), y(1, 2));
					break;
				case 10:
					a < 0 ? (y(3, 0), y(1, 2)) : (y(3, 2), y(0, 1));
					break;
			}
		}
	}
	let b = new Uint8Array(r * (n + 2) * 2), x = [];
	for (let e of c.keys()) {
		if (b[e]) continue;
		let t = [], n = -1, r = e;
		for (; r >= 0 && !b[r];) {
			b[r] = 1, t.push(s.get(r));
			let e = -1;
			for (let t of c.get(r) ?? []) if (t !== n && !b[t]) {
				e = t;
				break;
			}
			n = r, r = e;
		}
		t.length >= 4 && x.push(t);
	}
	return x;
}
var fe = (e) => {
	let t = 0;
	for (let n = 0; n < e.length; n++) {
		let r = e[n], i = e[(n + 1) % e.length];
		t += r[0] * i[1] - i[0] * r[1];
	}
	return t / 2;
};
function pe(e, t, n, r, i = 1) {
	let a = "";
	for (let o of de(e, t.w, t.h)) {
		let e = o.map(([e, n]) => [t.x0 + e * t.step, t.y0 + n * t.step]), s = e.map(([e, t]) => n(e, t)), c = r ? e.map(([e, t], n) => s[n] && r(e, t)) : void 0;
		if (s.every(Boolean)) {
			(!c || c.filter(Boolean).length >= i) && (a += " " + ve(e, t.step, !0));
			continue;
		}
		let l = s.indexOf(!1), u = [], d = 0, f = () => {
			u.length > 3 && (!c || d >= i) && (a += " " + ve(u, t.step, !1)), u = [], d = 0;
		};
		for (let t = 1; t <= e.length; t++) {
			let n = (l + t) % e.length;
			s[n] ? (u.push(e[n]), c?.[n] && d++) : f();
		}
		f();
	}
	return a.trim();
}
function me(e, t, n, r) {
	let i = (i, a) => i < 0 || a < 0 || i >= t || a >= n ? r : e[a * t + i], a = new Uint8Array(e.length);
	for (let t = 0; t < e.length; t++) a[t] = +(e[t] < 0);
	let o = (e, o, s) => o >= 0 && s >= 0 && o < t && s < n && a[s * t + o] ? e : Math.max(e, Math.min(i(o, s), r) - r);
	for (let i = 0; i < n; i++) for (let n = 0; n < t; n++) {
		let s = i * t + n;
		if (!a[s]) continue;
		let c = o(o(o(o(-Infinity, n + 1, i), n - 1, i), n, i + 1), n, i - 1);
		c > -Infinity && (e[s] = Math.min(c, -.02 * r));
	}
}
function he(e, t, n) {
	let r = n ? [...e, e[0]] : e, i = [r[0]], a = 0;
	for (let e = 1; e < r.length; e++) {
		let [n, o] = r[e - 1], [s, c] = r[e], l = Math.hypot(s - n, c - o);
		if (l < 1e-9) continue;
		let u = t - a;
		for (; u <= l;) i.push([n + (s - n) * u / l, o + (c - o) * u / l]), u += t;
		a = l - (u - t);
	}
	if (n) {
		let e = i[i.length - 1], n = i[0];
		i.length > 1 && Math.hypot(e[0] - n[0], e[1] - n[1]) < t * .5 && i.pop();
	} else {
		let e = i[i.length - 1], n = r[r.length - 1];
		Math.hypot(e[0] - n[0], e[1] - n[1]) > t * .25 ? i.push(n) : i[i.length - 1] = n;
	}
	return i;
}
function ge(e, t, n) {
	let r = e.length;
	return e.map((i, a) => {
		if (!n && (a < t || a >= r - t)) return 0;
		let o = e[(a - t + r) % r], s = e[(a + t) % r], c = i[0] - o[0], l = i[1] - o[1], u = s[0] - i[0], d = s[1] - i[1], f = Math.hypot(c, l) * Math.hypot(u, d) || 1;
		return Math.acos(ue((c * u + l * d) / f, -1, 1));
	});
}
var _e = 70 * Math.PI / 180;
function ve(e, t, n) {
	if (e.length < 2) return "";
	let r = Math.max(.5, t), i = he(e, r, n);
	i.length < (n ? 3 : 2) && (i = e);
	let a = i.length, o = ge(i, 2, n), s = new Uint8Array(a);
	for (let e = 0; e < a; e++) o[e] > _e && o[e] >= o[(e - 1 + a) % a] && o[e] >= o[(e + 1) % a] && (s[e] = 1);
	n || (s[0] = s[a - 1] = 1);
	for (let e = 0; e < 2; e++) {
		let e = i.map((e) => [e[0], e[1]]);
		for (let t = 0; t < a; t++) {
			if (s[t]) continue;
			let r = [
				1,
				4,
				6,
				4,
				1
			], o = 0, c = 0, l = 0;
			for (let e = -2; e <= 2; e++) {
				let u = t + e;
				if (n) u = (u + a) % a;
				else if (u < 0 || u >= a) continue;
				e && s[u] && Math.abs(e) > 1 || (o += i[u][0] * r[e + 2], c += i[u][1] * r[e + 2], l += r[e + 2]);
			}
			e[t] = [o / l, c / l];
		}
		i = e;
	}
	let c = [], l = [...s].map((e, t) => e ? t : -1).filter((e) => e >= 0), u = r * .3, d = (e, t, n) => {
		let r = ((t - e) % a + a) % a, [o, s] = i[e], [c, l] = i[t % a], f = Math.hypot(c - o, l - s), p = -1, m = u;
		for (let t = 1; t < r; t++) {
			let n = i[(e + t) % a], r = f < 1e-9 ? Math.hypot(n[0] - o, n[1] - s) : Math.abs((c - o) * (s - n[1]) - (o - n[0]) * (l - s)) / f;
			r > m && (m = r, p = (e + t) % a);
		}
		p < 0 ? n.push(e) : (d(e, p, n), d(p, t, n));
	};
	if (l.length >= (n ? 1 : 2)) {
		for (let e = 0; e < l.length; e++) {
			let t = l[e], r = l[(e + 1) % l.length];
			if (!n && e === l.length - 1) break;
			d(t, r === t ? t + a : r, c);
		}
		n || c.push(a - 1);
	} else {
		let e = 0, t = 0;
		for (let n = 1; n < a; n++) {
			let r = Math.hypot(i[n][0] - i[0][0], i[n][1] - i[0][1]);
			r > t && (t = r, e = n);
		}
		d(0, e, c), d(e, a, c);
	}
	if (c.length < (n ? 3 : 2)) return n ? ye(i) : "";
	let f = (e, t) => {
		let r = s[e] && t < 0 ? e : e + 1, o = s[e] && t > 0 ? e : e - 1, c = i[n ? (o + a) % a : ue(o, 0, a - 1)], l = i[n ? (r + a) % a : ue(r, 0, a - 1)], u = l[0] - c[0], d = l[1] - c[1], f = Math.hypot(u, d) || 1;
		return [u / f, d / f];
	}, p = `M${le(i[c[0]][0])} ${le(i[c[0]][1])}`, m = n ? c.length : c.length - 1;
	for (let e = 0; e < m; e++) {
		let t = c[e], n = c[(e + 1) % c.length], o = i[t], s = i[n], l = Math.hypot(s[0] - o[0], s[1] - o[1]), u = f(t, 1), d = f(n, -1), m = l / 3, h = [o[0] + u[0] * m, o[1] + u[1] * m], g = [s[0] - d[0] * m, s[1] - d[1] * m];
		if (l > 1e-9) {
			let e = (s[0] - o[0]) / l, c = (s[1] - o[1]) / l, u = ((n - t) % a + a) % a, d = 0;
			for (let n = 1; n < u; n++) {
				let r = i[(t + n) % a];
				d = Math.max(d, Math.abs((r[0] - o[0]) * c - (r[1] - o[1]) * e));
			}
			let f = d * 1.4 + r * .1, p = (t, n) => {
				let r = (n[0] - t[0]) * e + (n[1] - t[1]) * c, i = (n[0] - t[0]) * c - (n[1] - t[1]) * e;
				if (Math.abs(i) <= f) return n;
				let a = Math.sign(i) * f;
				return [t[0] + e * r + c * a, t[1] + c * r - e * a];
			};
			h = p(o, h), g = p(s, g);
		}
		p += ` C${le(h[0])} ${le(h[1])} ${le(g[0])} ${le(g[1])} ${le(s[0])} ${le(s[1])}`;
	}
	return n ? p + " Z" : p;
}
function ye(e) {
	let t = e.length, n = (e, t) => [(e[0] + t[0]) / 2, (e[1] + t[1]) / 2], r = n(e[t - 1], e[0]), i = `M${le(r[0])} ${le(r[1])}`;
	for (let r = 0; r < t; r++) {
		let a = n(e[r], e[(r + 1) % t]);
		i += ` Q${le(e[r][0])} ${le(e[r][1])} ${le(a[0])} ${le(a[1])}`;
	}
	return i + " Z";
}
function be(e, t, n = 3) {
	return de(e, t.w, t.h).filter((e) => Math.abs(fe(e)) >= n).map((e) => ve(e.map(([e, n]) => [t.x0 + e * t.step, t.y0 + n * t.step]), t.step, !0)).filter(Boolean).join(" ");
}
//#endregion
//#region ../../../../../../private/tmp/pencil-animestudio-source/packages/core/src/solid.ts
var xe = .75, Se = (() => {
	let e = [
		-.5,
		-.62,
		.6
	], t = Math.hypot(...e);
	return [
		e[0] / t,
		e[1] / t,
		e[2] / t
	];
})(), Ce = -.02;
function we(e) {
	if (e.kind === "cone") {
		let { a: t, b: n, ra: r, rb: i } = e, a = n[0] - t[0], o = n[1] - t[1], s = n[2] - t[2], c = a * a + o * o + s * s;
		return c < 1e-9 ? (e, n, i) => ce(e - t[0], n - t[1], i - t[2]) - r : (e, n, l) => {
			let u = e - t[0], d = n - t[1], f = l - t[2], p = Math.max(0, Math.min(1, (u * a + d * o + f * s) / c));
			return ce(u - a * p, d - o * p, f - s * p) - (r + (i - r) * p);
		};
	}
	if (e.kind === "ellipsoid") {
		let { c: t, m: n, h: r } = e;
		return (e, i, a) => {
			let o = e - t[0], s = i - t[1], c = a - t[2], l = (n[0] * o + n[1] * s + n[2] * c) / r[0], u = (n[3] * o + n[4] * s + n[5] * c) / r[1], d = (n[6] * o + n[7] * s + n[8] * c) / r[2], f = Math.sqrt(l * l + u * u + d * d), p = Math.sqrt((l / r[0]) ** 2 + (u / r[1]) ** 2 + (d / r[2]) ** 2);
			return p === 0 ? -Math.min(...r) : f * (f - 1) / p;
		};
	}
	let { c: t, m: n, h: r, round: i } = e;
	return (e, a, o) => {
		let s = e - t[0], c = a - t[1], l = o - t[2], u = Math.abs(n[0] * s + n[1] * c + n[2] * l) - r[0] + i, d = Math.abs(n[3] * s + n[4] * c + n[5] * l) - r[1] + i, f = Math.abs(n[6] * s + n[7] * c + n[8] * l) - r[2] + i;
		return ce(Math.max(u, 0), Math.max(d, 0), Math.max(f, 0)) + Math.min(Math.max(u, d, f), 0) - i;
	};
}
function Te(e, t) {
	let n = e.map(we);
	return n.length === 1 ? n[0] : (e, r, i) => {
		let a = n[0](e, r, i);
		for (let o = 1; o < n.length; o++) {
			let s = n[o](e, r, i);
			if (t <= 0) a = Math.min(a, s);
			else {
				let e = Math.max(t - Math.abs(a - s), 0) / t;
				a = Math.min(a, s) - e * e * t * .25;
			}
		}
		return a;
	};
}
var Ee = class {
	k;
	n;
	kind;
	p;
	box;
	bounded;
	lb;
	cx;
	constructor(e, t) {
		this.k = t;
		let n = this.n = e.length;
		this.kind = new Int8Array(n), this.p = new Float64Array(n * 16), this.box = new Float64Array(n * 4), this.bounded = new Uint8Array(n), this.lb = new Float64Array(n), this.cx = new Float64Array(n * 5), e.forEach((e, t) => {
			let n = t * 16, r = this.p;
			if (e.kind === "box") {
				let n = e.h, r = n[0] >= n[1] && n[0] >= n[2] ? 0 : n[1] >= n[2] ? 1 : 2, i = Math.hypot(...n.filter((e, t) => t !== r));
				this.box.set([
					i,
					0,
					e.m[r * 3] * n[r],
					e.m[r * 3 + 1] * n[r]
				], t * 4);
			}
			if (e.kind === "cone") {
				let { a: i, b: a, ra: o, rb: s } = e, c = a[0] - i[0], l = a[1] - i[1], u = a[2] - i[2], d = c * c + l * l + u * u;
				this.kind[t] = d < 1e-9 ? 3 : 0, r.set([
					i[0],
					i[1],
					i[2],
					c,
					l,
					u,
					d,
					o,
					s
				], n), this.bounded[t] = 1;
			} else {
				this.kind[t] = e.kind === "ellipsoid" ? 1 : 2, r.set([
					e.c[0],
					e.c[1],
					e.c[2],
					...e.m,
					...e.h,
					e.kind === "box" ? e.round : 0
				], n);
				let i = e.m, a = [
					0,
					1,
					2
				].every((e) => [
					0,
					1,
					2
				].every((t) => Math.abs(i[e * 3] * i[t * 3] + i[e * 3 + 1] * i[t * 3 + 1] + i[e * 3 + 2] * i[t * 3 + 2] - +(e === t)) < 1e-9));
				this.bounded[t] = +!!a;
			}
		});
	}
	miss = -Infinity;
	column(e, t) {
		let n = this.p, r = this.cx, i = Infinity;
		for (let a = 0; a < this.n; a++) {
			let o = a * 16, s = a * 5;
			if (this.kind[a] === 0 || this.kind[a] === 3) {
				let r = e - n[o], i = t - n[o + 1], s = this.kind[a] === 0 ? n[o + 3] : 0, c = this.kind[a] === 0 ? n[o + 4] : 0, l = s * s + c * c, u = l > 0 ? Math.max(0, Math.min(1, (r * s + i * c) / l)) : 0, d = r - s * u, f = i - c * u;
				this.lb[a] = Math.sqrt(d * d + f * f) * .9999999 - 1e-4 - Math.max(n[o + 7], n[o + 8]);
			} else if (this.bounded[a] && this.kind[a] === 1) {
				let r = n[o + 12], i = n[o + 13], s = n[o + 14], c = Math.max(r, i, s), l = Math.min(r, i, s), u = e - n[o], d = t - n[o + 1], f = Math.sqrt(u * u + d * d) * .9999999 - 1e-4;
				this.lb[a] = f > c && l > 0 ? (f / c - 1) * l * .9999999 - 1e-4 : -Infinity;
			} else if (this.bounded[a]) {
				let r = a * 4, i = this.box, s = i[r + 2], c = i[r + 3], l = i[r], u = e - (n[o] - s), d = t - (n[o + 1] - c), f = 2 * s, p = 2 * c, m = f * f + p * p, h = m > 0 ? Math.max(0, Math.min(1, (u * f + d * p) / m)) : 0, g = u - f * h, _ = d - p * h;
				this.lb[a] = Math.sqrt(g * g + _ * _) * .9999999 - 1e-4 - l * 1.0000001;
			} else this.lb[a] = -Infinity;
			this.lb[a] >= i || (i = i === i ? this.lb[a] : i);
			let c = e - n[o], l = t - n[o + 1];
			r[s] = c, r[s + 1] = l, this.kind[a] === 0 ? r[s + 2] = c * n[o + 3] + l * n[o + 4] : (this.kind[a] === 1 || this.kind[a] === 2) && (r[s + 2] = n[o + 3] * c + n[o + 4] * l, r[s + 3] = n[o + 6] * c + n[o + 7] * l, r[s + 4] = n[o + 9] * c + n[o + 10] * l);
		}
		this.miss = i - (this.n - 1) * Math.max(this.k, 0) / 4 - 1e-4;
	}
	hitZ = -Infinity;
	march(e, t, n, r = !1) {
		let i = t + 1, a = Infinity, o = 0, s = !1;
		for (this.hitZ = -Infinity; i > e - 1;) {
			let e = this.at(i);
			if (e < a && (a = e), e <= 0) {
				if (!s && (s = !0, this.hitZ = i, r)) return this.resumeZ = i - Math.max(n, -e * .8), this.resumeDeep = -e > 0 ? -e : 0, -.05;
				-e > o && (o = -e), i -= Math.max(n, -e * .8);
			} else {
				if (s) break;
				i -= Math.max(n, e * .9);
			}
		}
		return s ? -Math.max(o, .05) : a;
	}
	resumeZ = 0;
	resumeDeep = 0;
	resume(e, t, n, r) {
		for (; n > e - 1;) {
			let e = this.at(n);
			if (e > 0) break;
			-e > r && (r = -e), n -= Math.max(t, -e * .8);
		}
		return -Math.max(r, .05);
	}
	at(e) {
		let t = this.p, n = this.cx, r = this.k, i = this.n, a = this.lb, o = this.kind, s = Infinity;
		for (let c = 0; c < i; c++) {
			if (r <= 0 ? a[c] > s : a[c] >= s + r) continue;
			let l;
			if (o[c] === 0) {
				let r = c * 16, i = c * 5, a = n[i], o = n[i + 1], s = e - t[r + 2], u = t[r + 3], d = t[r + 4], f = t[r + 5], p = t[r + 7], m = t[r + 8], h = Math.max(0, Math.min(1, (n[i + 2] + s * f) / t[r + 6]));
				l = ce(a - u * h, o - d * h, s - f * h) - (p + (m - p) * h);
			} else l = this.shape(c, e, t, n);
			if (i === 1) return l;
			let u = r - Math.abs(s - l);
			if (r <= 0 || u <= 0) s = Math.min(s, l);
			else {
				let e = u / r;
				s = Math.min(s, l) - e * e * r * .25;
			}
		}
		return s;
	}
	shape(e, t, n, r) {
		let i = e * 16, a = e * 5, o = r[a], s = r[a + 1], c = t - n[i + 2];
		switch (this.kind[e]) {
			case 0: {
				let e = n[i + 3], t = n[i + 4], l = n[i + 5], u = n[i + 7], d = n[i + 8], f = Math.max(0, Math.min(1, (r[a + 2] + c * l) / n[i + 6]));
				return ce(o - e * f, s - t * f, c - l * f) - (u + (d - u) * f);
			}
			case 3: return ce(o, s, c) - n[i + 7];
			case 1: {
				let e = n[i + 12], t = n[i + 13], o = n[i + 14], s = (r[a + 2] + n[i + 5] * c) / e, l = (r[a + 3] + n[i + 8] * c) / t, u = (r[a + 4] + n[i + 11] * c) / o, d = Math.sqrt(s * s + l * l + u * u), f = Math.sqrt((s / e) ** 2 + (l / t) ** 2 + (u / o) ** 2);
				return f === 0 ? -Math.min(e, t, o) : d * (d - 1) / f;
			}
			default: {
				let e = n[i + 15], t = Math.abs(r[a + 2] + n[i + 5] * c) - n[i + 12] + e, o = Math.abs(r[a + 3] + n[i + 8] * c) - n[i + 13] + e, s = Math.abs(r[a + 4] + n[i + 11] * c) - n[i + 14] + e;
				return ce(Math.max(t, 0), Math.max(o, 0), Math.max(s, 0)) + Math.min(Math.max(t, o, s), 0) - e;
			}
		}
	}
};
function De(e) {
	if (e.kind === "cone") {
		let t = Math.max(e.ra, e.rb);
		return [
			Math.min(e.a[0], e.b[0]) - t,
			Math.min(e.a[1], e.b[1]) - t,
			Math.max(e.a[0], e.b[0]) + t,
			Math.max(e.a[1], e.b[1]) + t,
			Math.min(e.a[2], e.b[2]) - t,
			Math.max(e.a[2], e.b[2]) + t
		];
	}
	let t = (e.kind === "ellipsoid" ? Math.max(...e.h) : Math.hypot(...e.h)) * (e.grow ?? 1);
	return [
		e.c[0] - t,
		e.c[1] - t,
		e.c[0] + t,
		e.c[1] + t,
		e.c[2] - t,
		e.c[2] + t
	];
}
var Oe = (e, t) => [
	e[0] * t[0] + e[1] * t[1] + e[2] * t[2],
	e[3] * t[0] + e[4] * t[1] + e[5] * t[2],
	e[6] * t[0] + e[7] * t[1] + e[8] * t[2]
];
function ke(e, t) {
	let n = Math.cos(e), r = Math.sin(e), i = Math.cos(t), a = Math.sin(t);
	return [
		n,
		0,
		r,
		-r * a,
		i,
		n * a,
		-r * i,
		-a,
		n * i
	];
}
function Ae(e, t, n = ke(t.yaw, t.pitch)) {
	let r = t.k ?? 1;
	return (i) => {
		let a = e.byIndex.get(i.bone), o = e.bones[a], s = [
			((o.to[0] - o.from[0]) * i.t + i.at[0]) * r,
			((o.to[1] - o.from[1]) * i.t + i.at[1]) * r,
			((o.to[2] - o.from[2]) * i.t + i.at[2]) * r
		], c = Oe(t.rot[a], s), l = Oe(n, [
			t.pos[a][0] + c[0],
			t.pos[a][1] + c[1],
			t.pos[a][2] + c[2]
		]);
		return [
			l[0] + t.off[0],
			l[1] + t.off[1],
			l[2]
		];
	};
}
function je(e, t, n, r) {
	if (!e.open?.length) return [];
	let i = Ae(t, n);
	return e.open.map((e) => {
		let t = i(e.at), a = e.on && r ? r(e.on.bone, e.on.at) : t;
		return [
			a[0],
			a[1],
			t[2],
			e.r * (n.k ?? 1)
		];
	});
}
function Me(e, t, n) {
	let r = ke(n.yaw, n.pitch), i = n.k ?? 1, a = Ae(t, n, r), o = (r) => e.fill || !n.drawn ? void 0 : n.drawn.get(t.byIndex.get(r));
	if (e.shapes.some((e) => o(e.kind === "cone" ? e.from.bone : e.at.bone) || e.kind === "cone" && o(e.to.bone))) {
		let s = (e) => {
			let s = t.byIndex.get(e.bone), c = t.bones[s], l = o(e.bone);
			if (!l) return a(e);
			let u = [
				((c.to[0] - c.from[0]) * e.t + e.at[0]) * i,
				((c.to[1] - c.from[1]) * e.t + e.at[1]) * i,
				((c.to[2] - c.from[2]) * e.t + e.at[2]) * i
			], d = Oe(r, [
				n.pos[s][0] + u[0],
				n.pos[s][1] + u[1],
				n.pos[s][2] + u[2]
			]), f = d[0] + n.off[0] - l.o[0], p = d[1] + n.off[1] - l.o[1], [m, h, g, _] = l.A;
			return [
				l.o[0] + m * f + g * p,
				l.o[1] + h * f + _ * p,
				d[2]
			];
		};
		return e.shapes.map((e) => {
			if (e.kind === "cone") return {
				kind: "cone",
				a: s(e.from),
				b: s(e.to),
				ra: e.r[0] * i,
				rb: e.r[1] * i
			};
			let a = o(e.at.bone), c = a ? [
				1,
				0,
				0,
				0,
				1,
				0,
				0,
				0,
				1
			] : n.rot[t.byIndex.get(e.at.bone)], l = [
				0,
				1,
				2
			].flatMap((e) => [
				0,
				1,
				2
			].map((t) => r[e * 3] * c[t] + r[e * 3 + 1] * c[3 + t] + r[e * 3 + 2] * c[6 + t])), u = [
				l[0],
				l[3],
				l[6],
				l[1],
				l[4],
				l[7],
				l[2],
				l[5],
				l[8]
			], d = 1;
			if (a) {
				let [e, t, n, r] = a.A, i = e * r - t * n || 1e-9, o = r / i, s = -t / i, c = -n / i, l = e / i;
				u = [
					0,
					3,
					6
				].flatMap((e) => [
					u[e] * o + u[e + 1] * s,
					u[e] * c + u[e + 1] * l,
					u[e + 2]
				]), d = Math.max(1, Math.hypot(e, t) + Math.hypot(n, r));
			}
			let f = i === 1 ? e.kind === "ellipsoid" ? e.radii : e.size : (e.kind === "ellipsoid" ? e.radii : e.size).map((e) => e * i), p = d > 1 ? { grow: d } : {};
			return e.kind === "ellipsoid" ? {
				kind: "ellipsoid",
				c: s(e.at),
				m: u,
				h: f,
				...p
			} : {
				kind: "box",
				c: s(e.at),
				m: u,
				h: f,
				round: e.round * i,
				...p
			};
		});
	}
	return e.shapes.map((e) => {
		if (e.kind === "cone") return {
			kind: "cone",
			a: a(e.from),
			b: a(e.to),
			ra: e.r[0] * i,
			rb: e.r[1] * i
		};
		let o = n.rot[t.byIndex.get(e.at.bone)], s = [
			0,
			1,
			2
		].flatMap((e) => [
			0,
			1,
			2
		].map((t) => r[e * 3] * o[t] + r[e * 3 + 1] * o[3 + t] + r[e * 3 + 2] * o[6 + t])), c = [
			s[0],
			s[3],
			s[6],
			s[1],
			s[4],
			s[7],
			s[2],
			s[5],
			s[8]
		];
		return e.kind === "ellipsoid" ? {
			kind: "ellipsoid",
			c: a(e.at),
			m: c,
			h: i === 1 ? e.radii : e.radii.map((e) => e * i)
		} : {
			kind: "box",
			c: a(e.at),
			m: c,
			h: i === 1 ? e.size : e.size.map((e) => e * i),
			round: e.round * i
		};
	});
}
var Ne = /* @__PURE__ */ new Map(), Pe = 256;
function Fe(e, t, n, r) {
	let i = (e) => [
		e.fill ?? "",
		e.shade ?? "",
		e.stroke ?? "",
		e.strokeWidth,
		e.blend,
		+!!e.seamless,
		e.over ?? 0,
		e.margin ?? 0,
		(e.join ?? []).join(",")
	].join(""), a = (e) => e.shapes.map((e) => +!!e.under).join("");
	return n + "|" + e.map((e, n) => i(e) + a(e) + "" + t[n] + (r[n].length ? "" + r[n].map((e) => e.join(",")).join(";") : "")).join("/");
}
var Ie = (e) => {
	let t = e.kind === "cone" ? [
		...e.a,
		...e.b,
		e.ra,
		e.rb
	] : [
		...e.c,
		...e.m,
		...e.h,
		e.kind === "box" ? e.round : -1
	];
	return e.kind + ":" + t.join(",");
};
function Le(e, t, n, r, i) {
	let a = e.map((e) => Me(e, n, r)), o = a.map((e) => e.map(Ie).join(";")), s = e.map((e) => je(e, n, r, i)), c = Fe(e, o, t, s), l = Ne.get(c);
	if (l) return Ne.delete(c), Ne.set(c, l), l;
	let u = Je(e, a, t, o, s);
	return Ne.set(c, u), Ne.size > Pe && Ne.delete(Ne.keys().next().value), u;
}
var Re = 1, ze = 2, Be = /* @__PURE__ */ new Map(), Ve = 0, He = 2e6, Ue = /* @__PURE__ */ new Map(), We = 1024;
function Ge(e, t, n, r) {
	if (!Number.isInteger(n) || n <= 0) return;
	let i = n + "|" + t + "|" + e, a = Be.get(i);
	if (a) return Be.delete(i), Be.set(i, a), a;
	if (!Ue.delete(i)) {
		Ue.set(i, !0), Ue.size > We && Ue.delete(Ue.keys().next().value);
		return;
	}
	let o = Math.floor((r[0] - n * 2) / n) * n, s = Math.floor((r[1] - n * 2) / n) * n, c = Math.floor((r[2] + n * 2 - o) / n) + 1, l = Math.floor((r[3] + n * 2 - s) / n) + 1;
	if (!(c > 0 && l > 0) || !Number.isSafeInteger(o) || !Number.isSafeInteger(s) || c * l > He / 4) return;
	let u = {
		ox: o,
		oy: s,
		w: c,
		h: l,
		val: new Float32Array(c * l),
		depth: new Float32Array(c * l),
		done: new Uint8Array(c * l),
		rz: new Float64Array(c * l),
		rd: new Float64Array(c * l)
	};
	Be.set(i, u), Ve += c * l;
	for (let [e, t] of Be) {
		if (Ve <= He) break;
		Be.delete(e), Ve -= t.w * t.h;
	}
	return u;
}
function Ke(e, t, n, r, i) {
	let a = new Uint8Array(e.length), o = i ? n : t, s = i ? t : n, c = i ? 1 : t, l = i ? t : 1;
	for (let t = 0; t < o; t++) {
		let n = t * l, i = -Infinity;
		for (let t = 0; t < s; t++) e[n + t * c] && (i = t), t - i <= r && (a[n + t * c] = 1);
		i = Infinity;
		for (let t = s - 1; t >= 0; t--) e[n + t * c] && (i = t), i - t <= r && (a[n + t * c] = 1);
	}
	return a;
}
function qe(e, t, n, r, i) {
	let a = new Float32Array(e.length);
	for (let o = 0; o < n; o++) for (let s = 0; s < t; s++) {
		let c = -Infinity;
		for (let a = -r; a <= r; a++) {
			let r = i ? s + a : s, l = i ? o : o + a;
			r >= 0 && l >= 0 && r < t && l < n && (c = Math.max(c, e[l * t + r]));
		}
		a[o * t + s] = c;
	}
	return a;
}
function Je(e, t, n, r, i) {
	let a = t.map((e) => {
		let t = e.map(De);
		return [
			Math.min(...t.map((e) => e[0])),
			Math.min(...t.map((e) => e[1])),
			Math.max(...t.map((e) => e[2])),
			Math.max(...t.map((e) => e[3])),
			Math.min(...t.map((e) => e[4])),
			Math.max(...t.map((e) => e[5]))
		];
	}), o = e.map((e, t) => t).filter((n) => e[n].fill && t[n].length);
	if (!o.length) return [];
	let s = Math.floor(Math.min(...o.map((e) => a[e][0])) / n - 2) * n, c = Math.floor(Math.min(...o.map((e) => a[e][1])) / n - 2) * n, l = {
		x0: s,
		y0: c,
		step: n,
		w: Math.ceil((Math.max(...o.map((e) => a[e][2])) - s) / n) + 3,
		h: Math.ceil((Math.max(...o.map((e) => a[e][3])) - c) / n) + 3
	}, u = l.w * l.h, d = e.map((e, n) => Te(t[n], e.blend)), f = n * .25, p = [], m = [], h = [], g = [], _ = [], v = [], y = (e, t, r) => {
		if (!e) return -1;
		let i = (t - e.ox) / n, a = (r - e.oy) / n;
		return i >= 0 && a >= 0 && i < e.w && a < e.h && Number.isInteger(i) && Number.isInteger(a) ? a * e.w + i : -1;
	}, b = (t) => e[t].seamless ? 3 : 1, x = (i, o) => {
		let [s, c, d, x, S, C] = a[i], w = v[i] = Ge(r[i], e[i].blend, n, a[i]), T, E = new Float32Array(u).fill(n * 4), D = new Float32Array(u).fill(-Infinity), O = o ? void 0 : h[i] = new Uint8Array(u), k = o ? void 0 : g[i] = new Float64Array(u), A = o ? void 0 : _[i] = new Float64Array(u);
		for (let r = 0; r < l.h; r++) {
			let a = l.y0 + r * n;
			if (!(a < c - n * 2 || a > x + n * 2)) for (let c = 0; c < l.w; c++) {
				let u = l.x0 + c * n;
				if (u < s - n * 2 || u > d + n * 2) continue;
				let p = r * l.w + c;
				if (o && !o[p]) continue;
				let m = y(w, u, a);
				if (m >= 0 && (w.done[m] === Re || w.done[m] === ze && (o || w.val[m] < 0))) {
					E[p] = w.val[m], D[p] = w.depth[m], O && w.done[m] === ze && E[p] < 0 && (O[p] = 1, k[p] = w.rz[m], A[p] = w.rd[m]);
					continue;
				}
				T ??= new Ee(t[i], e[i].blend), T.column(u, a);
				let h = Re;
				T.miss > (o ? 0 : b(i) * n * 1.001) ? h = o ? ze : Re : (E[p] = T.march(S, C, f, !0), T.hitZ !== -Infinity && (D[p] = T.hitZ), E[p] < 0 && (h = ze, O && (O[p] = 1, k[p] = T.resumeZ, A[p] = T.resumeDeep))), m >= 0 && (w.val[m] = E[p], w.depth[m] = D[p], w.done[m] = h, w.rz[m] = T.resumeZ, w.rd[m] = T.resumeDeep);
			}
		}
		if (O) {
			me(E, l.w, l.h, n);
			for (let e = 0; e < l.h; e++) for (let t = 0; t < l.w; t++) {
				let n = e * l.w + t;
				O[n] && (t === 0 || e === 0 || t === l.w - 1 || e === l.h - 1 || E[n - 1] >= 0 || E[n + 1] >= 0 || E[n - l.w] >= 0 || E[n + l.w] >= 0) && (O[n] = 0);
			}
		}
		p[i] = E, m[i] = D;
	}, S = (r, i) => {
		let o = h[r], s = p[r], c = v[r], d = a[r][4], b;
		for (let a = 0; a < u; a++) {
			if (!o[a] || !i[a]) continue;
			let u = l.x0 + a % l.w * n, p = l.y0 + Math.floor(a / l.w) * n, h = y(c, u, p);
			if (h >= 0 && c.done[h] === Re) {
				s[a] = c.val[h];
				continue;
			}
			b ??= new Ee(t[r], e[r].blend), b.column(u, p), s[a] = b.resume(d, f, g[r][a], _[r][a]), h >= 0 && (c.val[h] = s[a], c.depth[h] = m[r][a], c.done[h] = Re);
		}
	};
	for (let e of o) x(e);
	let C = new Uint8Array(u);
	for (let e of o) for (let t = 0; t < u; t++) p[e][t] < 0 && (C[t] = 1);
	let w = Ke(Ke(C, l.w, l.h, 7, !0), l.w, l.h, 7, !1), T = o.some((t) => e[t].seamless);
	e.forEach((e, n) => {
		!e.fill && t[n].length && x(n, e.margin || T ? w : C);
	}), e.forEach((e, t) => {
		if (e.fill || !e.margin || !p[t]) return;
		let r = Math.max(1, Math.round(e.margin / n)), i = new Float32Array(u).fill(-Infinity), a = (e, n) => e >= 0 && n >= 0 && e < l.w && n < l.h && p[t][n * l.w + e] < 0;
		for (let e = 0; e < u; e++) {
			if (p[t][e] >= 0) continue;
			let n = e % l.w, r = Math.floor(e / l.w);
			(!a(n - 1, r) || !a(n + 1, r) || !a(n, r - 1) || !a(n, r + 1)) && (i[e] = m[t][e]);
		}
		let o = qe(qe(i, l.w, l.h, r, !0), l.w, l.h, r, !1);
		for (let n = 0; n < u; n++) p[t][n] < 0 || o[n] === -Infinity || !w[n] || (p[t][n] = -.05, m[t][n] = o[n] - e.margin);
	});
	let E = new Float32Array(u);
	e.forEach((e, t) => {
		if (!(e.fill || !e.over || !p[t])) for (let n = 0; n < u; n++) p[t][n] < 0 && (E[n] = Math.max(E[n], e.over));
	});
	let D = o.map(() => void 0);
	o.forEach((r, i) => {
		if (!e[r].shapes.some((e) => e.under)) return;
		let a = t[r].map(we), o = new Float32Array(u);
		for (let t = 0; t < u; t++) {
			if (!E[t] || p[r][t] >= 0) continue;
			let i = l.x0 + t % l.w * n, s = l.y0 + Math.floor(t / l.w) * n, c = m[r][t], u = Infinity, d = 0;
			a.forEach((e, t) => {
				let n = e(i, s, c);
				n < u && (u = n, d = t);
			}), e[r].shapes[d].under && (o[t] = E[t]);
		}
		D[i] = o;
	});
	let O = new Map(o.map((e, t) => [e, D[t]])), k = (t) => e[t].stroke && e[t].strokeWidth > 0 ? `${e[t].stroke} ${e[t].strokeWidth}` : "", A = new Int16Array(e.length).fill(-1);
	for (let t of o) {
		A[t] = t;
		let n = e[t].join;
		if (!n?.length || !k(t)) continue;
		let r = o.find((r) => r < t && k(r) === k(t) && !!e[r].join?.some((e) => n.includes(e)));
		r !== void 0 && (A[t] = A[r]);
	}
	let j = new Int16Array(u).fill(-1);
	for (let t = 0; t < u; t++) {
		let n = -Infinity, r = -1;
		for (let i = 0; i < e.length; i++) {
			if (!p[i] || p[i][t] >= 0) continue;
			let e = m[i][t] - (O.get(i)?.[t] ?? 0);
			e > n + (r >= 0 && A[i] >= 0 && A[i] === A[r] ? xe : 0) && (n = e, r = i);
		}
		j[t] = r;
	}
	let M = Math.max(3, n * 2), N = Math.max(1, Math.round(4 / n)), ee = Math.max(3, Math.round(8 / n)), P = (e, t) => e < 0 || t < 0 || e >= l.w || t >= l.h ? -1 : t * l.w + e, F = (e) => (t, n) => e[Math.max(0, Math.min(l.h - 1, n)) * l.w + Math.max(0, Math.min(l.w - 1, t))], te = (e, t, r) => {
		let i = (t - l.x0) / n, a = (r - l.y0) / n, o = (t, n) => {
			let r = P(t, n);
			return r >= 0 && e[r] < 0;
		};
		for (let e of [!0, !1]) {
			let t = e ? i : a, n = e ? a : i, r = Math.round(n);
			if (!(Math.abs(n - r) > 1e-6)) for (let n of [Math.floor(t), Math.ceil(t) - 1]) {
				let t = e ? o(n, r) : o(r, n);
				if (t === (e ? o(n + 1, r) : o(r, n + 1))) continue;
				let i = t ? 1 : -1, a = t ? n + 1 : n;
				return e ? [
					a,
					r,
					i,
					0
				] : [
					r,
					a,
					0,
					i
				];
			}
		}
	}, ne = (t, r) => {
		let i = e[t].join;
		if (!i?.length) return;
		let a = e.map((e, n) => n !== t && A[n] !== A[t] && !!p[n] && !!e.join?.some((e) => i.includes(e)));
		if (!a.some(Boolean)) return;
		let o = (e, n) => {
			let r = P(e, n);
			if (r < 0) return !1;
			let i = j[r];
			return i >= 0 && a[i] && p[t][r] < 0 && m[i][r] - m[t][r] < M;
		}, s = F(r);
		return (e, t) => {
			let r = (e - l.x0) / n, i = (t - l.y0) / n, a = Math.round(r), c = Math.round(i), u = s(a + 1, c) - s(a - 1, c), d = s(a, c + 1) - s(a, c - 1), f = Math.hypot(u, d);
			if (!f) return o(a, c);
			u /= f, d /= f;
			for (let e of [
				.6,
				1.2,
				2
			]) if (o(Math.round(r + u * e), Math.round(i + d * e))) return !0;
			return !1;
		};
	}, re = (t) => {
		let r = e.map((e, t) => t).filter((t) => !e[t].fill && p[t]), i = (e, t) => e >= 0 && t >= 0 && e < l.w && t < l.h && r.some((n) => p[n][t * l.w + e] < 0), a = F(t);
		return (e, t) => {
			let r = Math.round((e - l.x0) / n), o = Math.round((t - l.y0) / n);
			for (let e = -2; e <= 2; e++) for (let t = -2; t <= 2; t++) if (i(r + t, o + e)) return !0;
			let s = a(r + 1, o) - a(r - 1, o), c = a(r, o + 1) - a(r, o - 1), u = Math.hypot(s, c);
			if (!u) return !1;
			s /= u, c /= u;
			let d = Math.max(2, Math.round(10 / n));
			for (let e = 1; e <= d; e++) if (i(Math.round(r + s * e), Math.round(o + c * e))) return !0;
			return !1;
		};
	}, I = (t, n) => {
		let r = ne(t, n), i = e[t].seamless ? re(n) : void 0;
		return r && i ? (e, t) => i(e, t) || r(e, t) : r ?? i;
	}, L = (e, t) => {
		let n = (n, r, i) => {
			let a = te(t, n, r);
			if (!a) return !1;
			let [o, s, c, l] = a, u = P(o, s);
			if (u < 0) return !1;
			let d = j[u];
			if (d < 0 || d === e || A[d] !== A[e] || p[e][u] < 0) return !1;
			for (let t = 1; t <= i; t++) {
				let n = P(o + c * t, s + l * t);
				if (n < 0 || j[n] < 0 || A[j[n]] !== A[e]) return !1;
			}
			return !0;
		};
		return {
			edge: (e, t) => n(e, t, 0),
			clear: (e, t) => n(e, t, N)
		};
	}, ie = (e, t, n) => {
		let r = t.flatMap((e) => i[e]);
		if (r.length) return (t, a) => {
			if (!r.some(([e, n, , r]) => (t - e) ** 2 + (a - n) ** 2 <= r * r)) return !1;
			let o = te(e, t, a), s = o ? P(o[0] - o[2], o[1] - o[3]) : -1, c = s >= 0 ? n(s) : -1;
			if (c < 0) return !1;
			for (let [e, n, r, o] of i[c]) if ((t - e) ** 2 + (a - n) ** 2 <= o * o && m[c][s] <= r + o * 3) return !0;
			return !1;
		};
	}, ae = [], R = [], z = (t, n) => {
		let r = e[t];
		n && R.push({
			d: n,
			attrs: {
				fill: "none",
				stroke: r.stroke,
				"stroke-width": r.strokeWidth,
				"stroke-linejoin": "round",
				"stroke-linecap": "round",
				"fill-rule": "evenodd"
			}
		});
	};
	for (let e of o) {
		let t = new Uint8Array(u);
		for (let n = 0; n < u; n++) j[n] !== e && (t[n] = 1);
		S(e, Ke(Ke(t, l.w, l.h, b(e), !0), l.w, l.h, b(e), !1));
	}
	for (let t of o) {
		let r = e[t], i = p[t], a = d[t], s = o.filter((e) => A[e] === A[t]);
		if (s.length > 1 && s[0] === t) {
			let n = new Float32Array(u);
			for (let e = 0; e < u; e++) {
				let r = j[e];
				if (r >= 0 && A[r] === A[t]) {
					n[e] = p[r][e];
					continue;
				}
				let i = Infinity;
				for (let t of s) i = Math.min(i, p[t][e]);
				n[e] = i < 0 ? 1 : i;
			}
			if (s.every((t) => e[t].fill === r.fill)) {
				let e = be(n, l);
				e && ae.push({
					d: e,
					attrs: {
						fill: r.fill,
						"fill-rule": "evenodd"
					}
				});
			}
			let i = new Map(s.map((e) => [e, I(e, n)])), a = ie(n, s, (e) => j[e]), o = (e, t) => {
				if (a?.(e, t)) return !0;
				let r = te(n, e, t), o = r ? P(r[0] - r[2], r[1] - r[3]) : -1, s = o >= 0 ? i.get(j[o]) : void 0;
				return !!s && s(e, t);
			};
			z(t, a || [...i.values()].some(Boolean) ? pe(n, l, (e, t) => !o(e, t)) : be(n, l));
		}
		let c = new Float32Array(u);
		for (let e = 0; e < u; e++) c[e] = i[e] < 0 ? j[e] === t ? i[e] : 1 : i[e];
		let f = be(c, l);
		if (!f) continue;
		if (ae.push({
			d: f,
			attrs: {
				fill: r.fill,
				"fill-rule": "evenodd"
			}
		}), r.shade) {
			let e = Math.max(1, n), i = new Float32Array(u).fill(1);
			for (let r = 0; r < u; r++) {
				if (j[r] !== t) continue;
				let o = l.x0 + r % l.w * n, s = l.y0 + Math.floor(r / l.w) * n, c = m[t][r], u = a(o + e, s, c) - a(o - e, s, c), d = a(o, s + e, c) - a(o, s - e, c), f = a(o, s, c + e) - a(o, s, c - e), p = ce(u, d, f) || 1;
				i[r] = ((u * Se[0] + d * Se[1] + f * Se[2]) / p - Ce) * 20;
			}
			let o = be(i, l, 6);
			o && ae.push({
				d: o,
				attrs: {
					fill: r.shade,
					"fill-rule": "evenodd"
				}
			});
		}
		if (!k(t)) continue;
		let h = ie(c, [t], () => t);
		if (s.length > 1) {
			let e = L(t, c), n = r.seamless ? re(c) : void 0;
			z(t, pe(c, l, (t, r) => e.edge(t, r) && !(n && n(t, r)) && !h?.(t, r), e.clear, ee));
		} else {
			let e = I(t, c);
			z(t, e || h ? pe(c, l, (t, n) => !e?.(t, n) && !h?.(t, n)) : f);
		}
	}
	return [...ae, ...R];
}
function Ye(e, t, n, r, i) {
	let a = -Infinity;
	for (let o of e) {
		if (o.fill) continue;
		let e = Me(o, t, n);
		if (!e.length) continue;
		let s = e.map(De);
		if (!s.some((e) => r >= e[0] && r <= e[2] && i >= e[1] && i <= e[3])) continue;
		let c = Te(e, o.blend), l = Math.max(...s.map((e) => e[5])), u = Math.min(...s.map((e) => e[4]));
		for (let e = l; e > u;) {
			let t = c(r, i, e);
			if (t <= 0) {
				a = Math.max(a, e);
				break;
			}
			e -= Math.max(.5, t * .9);
		}
	}
	return a;
}
//#endregion
//#region ../../../../../../private/tmp/pencil-animestudio-source/packages/core/src/pose3d.ts
function Xe(e, t, n) {
	let r = Infinity, i = -Infinity;
	for (let e of t) for (let t of [e.from, e.to]) r = Math.min(r, t[1]), i = Math.max(i, t[1]);
	let a = i - .1 * (i - r), o = [];
	return e.forEach((e, r) => {
		if (e.bones.length !== 2) return;
		let i = n.get(e.bones[0]), s = n.get(e.bones[1]);
		if (i === void 0 || s === void 0) return;
		let c = it(t[s].to, t[i].from);
		c[1] > 0 && c[1] >= Math.abs(c[0]) && c[1] >= Math.abs(c[2]) && t[s].to[1] >= a && o.push(r);
	}), o;
}
function Ze(e, t) {
	let n = new Set(Object.keys(t.bones)), r = [], i = /* @__PURE__ */ new Map();
	for (let a of e.bones) {
		if (!n.has(a.id)) continue;
		let o = a.parent;
		for (; o >= 0 && !n.has(e.bones[o].id);) o = e.bones[o].parent;
		i.set(a.index, r.length), r.push({
			index: a.index,
			parent: o,
			from: t.bones[a.id].from,
			to: t.bones[a.id].to
		});
	}
	let a = (t) => e.boneIndex.get(t), o = Xe(e.ik ?? [], r, i), s = (t.keepOut ?? []).flatMap((e) => {
		let t = a(e.bone);
		return t !== void 0 && i.has(t) ? [{
			bone: t,
			at: e.at,
			radii: e.radii
		}] : [];
	}), c = (t, n) => {
		for (let r = n; r >= 0; r = e.bones[r].parent) if (r === t) return !0;
		return !1;
	}, l = new Set(o.flatMap((t) => e.ik[t].bones)), u = [];
	for (let e of t.chains ?? []) {
		if (e.limb === !1) continue;
		let t = a(e.bones[e.bones.length - 1] ?? ""), n = t === void 0 ? void 0 : i.get(t);
		if (t === void 0 || n === void 0) continue;
		let o = r[n].parent;
		if (o < 0 || l.has(t) || l.has(o) || u.some((e) => e.lower === t)) continue;
		let d = s.flatMap((e, t) => c(e.bone, o) || c(o, e.bone) ? [] : [t]);
		d.length && u.push({
			upper: o,
			lower: t,
			keepOut: d
		});
	}
	let d = (t.torso ?? []).flatMap((e) => {
		let t = a(e.bone);
		return t !== void 0 && i.has(t) ? [{
			bone: t,
			at: e.at,
			radii: e.radii
		}] : [];
	}), f = (t.foreshorten ?? []).map(a).filter((e) => e !== void 0 && i.has(e)), p = /* @__PURE__ */ new Map();
	for (let e of f) {
		let t = r[i.get(e)], n = it(t.to, t.from), a = n[0] * n[0] + n[1] * n[1] + n[2] * n[2];
		if (a < 1e-9) continue;
		let o = .001, s;
		for (let i of r) {
			if (i.parent !== e) continue;
			let r = it(i.from, t.from), c = (r[0] * n[0] + r[1] * n[1] + r[2] * n[2]) / a, l = [
				r[0] - n[0] * c,
				r[1] - n[1] * c,
				r[2] - n[2] * c
			], u = Math.hypot(l[0], l[1], l[2]);
			u > o + 1e-6 && (o = u, s = [
				l[0] / u,
				l[1] / u,
				l[2] / u
			]);
		}
		s && p.set(e, s);
	}
	return {
		bones: r,
		byIndex: i,
		views: t.views,
		pitch: t.pitch ?? 0,
		chains: (t.chains ?? []).map((t) => ({
			bones: t.bones.map(a).filter((e) => e !== void 0),
			parts: t.parts.map((t) => e.partIndex.get(t)).filter((e) => e !== void 0),
			...t.tip ? { tip: !0 } : {},
			...t.margin === void 0 ? {} : { margin: t.margin },
			...t.behind && e.partIndex.get(t.behind) !== void 0 ? { behind: e.partIndex.get(t.behind) } : {},
			...t.limb === !1 ? { limb: !1 } : {}
		})),
		front: t.front ? e.partIndex.get(t.front) : void 0,
		back: t.back ? e.partIndex.get(t.back) : void 0,
		body: (t.body ?? ["body", "neck"]).map(a).filter((e) => e !== void 0),
		foreshorten: f,
		across: p,
		sideIk: o,
		keepOut: s,
		clear: u,
		torso: d,
		...t.torsoGap ? { torsoGap: t.torsoGap } : {}
	};
}
var Qe = (e, t) => [
	e[0] * t[0] + e[1] * t[3] + e[2] * t[6],
	e[0] * t[1] + e[1] * t[4] + e[2] * t[7],
	e[0] * t[2] + e[1] * t[5] + e[2] * t[8],
	e[3] * t[0] + e[4] * t[3] + e[5] * t[6],
	e[3] * t[1] + e[4] * t[4] + e[5] * t[7],
	e[3] * t[2] + e[4] * t[5] + e[5] * t[8],
	e[6] * t[0] + e[7] * t[3] + e[8] * t[6],
	e[6] * t[1] + e[7] * t[4] + e[8] * t[7],
	e[6] * t[2] + e[7] * t[5] + e[8] * t[8]
], $e = (e, t) => [
	e[0] * t[0] + e[1] * t[1] + e[2] * t[2],
	e[3] * t[0] + e[4] * t[1] + e[5] * t[2],
	e[6] * t[0] + e[7] * t[1] + e[8] * t[2]
], et = [
	1,
	0,
	0,
	0,
	1,
	0,
	0,
	0,
	1
], tt = (e) => {
	let t = Math.cos(e), n = Math.sin(e);
	return [
		1,
		0,
		0,
		0,
		t,
		n,
		0,
		-n,
		t
	];
}, nt = (e) => {
	let t = Math.cos(e), n = Math.sin(e);
	return [
		t,
		0,
		n,
		0,
		1,
		0,
		-n,
		0,
		t
	];
}, rt = (e) => {
	let t = Math.cos(e), n = Math.sin(e);
	return [
		t,
		-n,
		0,
		n,
		t,
		0,
		0,
		0,
		1
	];
}, it = (e, t) => [
	e[0] - t[0],
	e[1] - t[1],
	e[2] - t[2]
], at = (e, t) => [
	e[0] + t[0],
	e[1] + t[1],
	e[2] + t[2]
];
function ot(e, t, n) {
	let r = Math.cos(t), i = Math.sin(t), a = Math.cos(n), o = Math.sin(n), s = e[0] * r + e[2] * i, c = -e[0] * i + e[2] * r;
	return [
		s,
		e[1] * a + c * o,
		-e[1] * o + c * a
	];
}
var st = .98, ct = .982, lt = .012;
function ut(e, t, n, r, i, a, o, s) {
	let l = n.controls.view, f = typeof l == "string" ? l : l && typeof l == "object" && !Array.isArray(l) ? Object.entries(l).sort((e, t) => t[1] - e[1])[0]?.[0] ?? "profile" : "profile", g = (t.views[f] ?? t.views.profile ?? 0) * Math.PI / 180, _ = t.pitch * Math.PI / 180, x = e.bones[t.bones[0].index].parent, S = x >= 0 && Math.sqrt(Math.abs(r[x][0] * r[x][3] - r[x][1] * r[x][2])) || 1, C = [];
	for (let o of t.sideIk) {
		let s = e.ik[o];
		if (n.ikMix[o] <= 0 || i?.[s.id]) continue;
		let [l, u] = s.bones, d = t.bones[t.byIndex.get(l)], f = t.bones[t.byIndex.get(u)], p = f.to, m = Math.hypot(f.from[1] - d.from[1], f.from[2] - d.from[2]), h = Math.hypot(p[1] - f.from[1], p[2] - f.from[2]), _ = S === 1 ? r[l][5] - e.bones[l].setupWorld[5] : (r[l][5] - r[x][5]) / S - (e.bones[l].setupWorld[5] - e.bones[x].setupWorld[5]) + (r[x][5] - e.bones[x].setupWorld[5]) / S, b = a?.[s.id]?.[0] ?? 0, w = Math.sin(g), T = b && Math.abs(w) > .2 ? b / (S * w) : 0, E = p[2] - d.from[2] + n.ikX[o] + T, D = p[1] - d.from[1] + n.ikY[o] + (a?.[s.id]?.[1] ?? 0) - _, O = Math.hypot(E, D), k = m + h, A = k * lt, j = k - A, M = v(O > j ? j + A * (1 - Math.exp(-(O - j) / A)) : O, Math.abs(m - h) + .001, k - .001), N = Math.atan2(D, E), ee = v((m * m + M * M - h * h) / (2 * m * M), -1, 1), P = N - (n.ikBend[o] < 0 ? -s.bend : s.bend) * Math.acos(ee), F = [Math.cos(P) * m, Math.sin(P) * m], te = Math.atan2(Math.sin(N) * M - F[1], Math.cos(N) * M - F[0]), ne = Math.atan2(f.from[1] - d.from[1], f.from[2] - d.from[2]), re = Math.atan2(p[1] - f.from[1], p[2] - f.from[2]), I = v(n.ikMix[o], 0, 1);
		n.brot[l] += y((P - ne) / c) * I, n.brot[u] += y((te - P - (re - ne)) / c) * I, C.push(o);
	}
	let w = t.bones.length, T = Array(w), E = Array(w), D = () => {
		for (let r = 0; r < w; r++) {
			let i = t.bones[r], a = Qe(Qe(nt(n.bturn[i.index] * c), rt(n.bspread[i.index] * c)), tt(n.brot[i.index] * c));
			if (i.parent < 0) T[r] = a, E[r] = i.from;
			else {
				let n = t.byIndex.get(i.parent);
				T[r] = Qe(e.bones[i.index].inheritRotation ? T[n] : T[0], a), E[r] = at(E[n], $e(T[n], it(i.from, t.bones[n].from)));
			}
		}
	};
	D();
	let O = t.bones[0], k = [r[O.index][4], r[O.index][5]], A = ot(E[0], g, _), j = [k[0] - A[0], k[1] - A[1]], M = (e) => at(E[e], $e(T[e], it(t.bones[e].to, t.bones[e].from))), N = (e, r, i) => {
		let a = t.bones[e].index, o = t.bones[r].index;
		n.brot[a] = i[0], n.bspread[a] = i[1], n.brot[o] = i[2], n.bturn[o] = i[3];
	}, ee = [], P = !1;
	e.ik.forEach((r, o) => {
		let s = i?.[r.id];
		if (!s || r.bones.length !== 2 || t.sideIk.includes(o)) return;
		let c = t.byIndex.get(r.bones[0]), l = t.byIndex.get(r.bones[1]);
		if (c === void 0 || l === void 0 || t.bones[l].parent !== r.bones[0]) return;
		ee.push(o);
		let u = v(s.weight, 0, 1), d = Math.max(v(n.ikMix[o], 0, 1), u);
		if (d <= 0) return;
		let f = a?.[r.id], p = [r.restTarget[0] + n.ikX[o] + (f?.[0] ?? 0), r.restTarget[1] + n.ikY[o] + (f?.[1] ?? 0)], m = u / d, h = [p[0] + (s.point[0] - p[0]) * m, p[1] + (s.point[1] - p[1]) * m], y = s.depth ?? ot(E[c], g, _)[2], b = Nt(e, t, n, T, E, c, l, dt([h[0] - j[0], h[1] - j[1]], y, g, _), s.from ? dt(s.from, 0, g, _) : mt(t, T, E, c, l, .1));
		if (!b) return;
		let x = t.bones[c].index, S = t.bones[l].index, C = [
			n.brot[x],
			n.bspread[x],
			n.brot[S],
			n.bturn[S]
		];
		N(c, l, b.map((e, t) => C[t] + (e - C[t]) * d)), P = !0;
	}), P && D();
	let F = (r) => {
		let i = t.byIndex.get(r.upper), a = t.byIndex.get(r.lower), o = r.keepOut.map((e) => {
			let n = t.keepOut[e], r = t.byIndex.get(n.bone);
			return {
				c: at(E[r], $e(T[r], n.at)),
				r: T[r],
				radii: n.radii
			};
		});
		for (let r = 0; r < 2; r++) {
			let r = !1, s = bt(t, T, E, i, a, o);
			if (s) {
				let o = Nt(e, t, n, T, E, i, a, s.target, s.pole);
				o && (N(i, a, o), D(), r = !0);
			}
			if (te(i, a, o) && (r = !0), !r) break;
		}
	}, te = (r, i, a) => {
		let o = !1;
		for (let s = 0; s < 6; s++) {
			let s = E[r], c = M(i), l = Math.hypot(...it(c, s)), u = ht(c, a), d = [
				0,
				0,
				0
			], f = 0;
			for (let e of _t) {
				let t = ft(E[i], c, e), n = ht(t, a), r = l / (Math.hypot(...it(t, s)) || 1);
				Math.hypot(...n) * r > Math.hypot(...d) * f && ([d, f] = [n, r]);
			}
			let p = Math.hypot(...u) + Math.hypot(...d);
			if (p < 1e-9) break;
			let m = it(at(c, at(u, [
				f * d[0],
				f * d[1],
				f * d[2]
			])), s), h = Math.hypot(...m) || 1, g = at(s, [
				m[0] * l / h,
				m[1] * l / h,
				m[2] * l / h
			]), _ = Math.hypot(...it(t.bones[i].from, t.bones[r].from)), v = Nt(e, t, n, T, E, r, i, g, mt(t, T, E, r, i, .02 * Math.min(1, p / (.05 * _ || 1))));
			if (!v) break;
			N(r, i, v), D(), o = !0;
		}
		return o;
	}, ne = t.clear.map(() => ({
		way: 0,
		turn: [0, 0]
	}));
	t.clear.forEach((r, i) => {
		F(r);
		let a = 1 - v(o?.[i] ?? 0, 0, 1);
		if (a <= 0) return;
		let c = s?.arms[i];
		ne[i] = At(e, t, n, T, E, r, g, _, a, c && {
			from: c,
			max: Tt * Math.max(0, s.dt)
		}), (ne[i].turn[0] || ne[i].turn[1]) && (D(), F(r));
	});
	let re = new Set(e.ik.flatMap((e, t) => ee.includes(t) || i?.[e.id] ? e.bones : []));
	if (t.torso.length && t.torsoGap) for (let r of t.clear) !re.has(r.lower) && kt(e, t, n, T, E, r, g, _) && D();
	let I = /* @__PURE__ */ new Map(), L = /* @__PURE__ */ new Map(), ie = /* @__PURE__ */ new Map(), ae = new Set(t.chains.flatMap((e) => e.limb === !1 ? [] : e.bones)), R = new Set(t.foreshorten), z = E[0], oe = (e) => S === 1 ? e : [
		z[0] + (e[0] - z[0]) * S,
		z[1] + (e[1] - z[1]) * S,
		z[2] + (e[2] - z[2]) * S
	], se = S === 1 ? E : E.map(oe), ce = /* @__PURE__ */ new Map(), le = /* @__PURE__ */ new Map(), ue;
	for (let i = 0; i < w; i++) {
		let a = t.bones[i], o = e.bones[a.index], s = oe(M(i)), l = ot(se[i], g, _), f = ot(s, g, _), x = (e) => -e[0] * Math.sin(g) + e[2] * Math.cos(g);
		I.set(a.index, (x(se[i]) + x(s)) / 2), L.set(a.index, x(s)), ie.set(a.index, [
			f[0] + j[0],
			f[1] + j[1],
			f[2]
		]);
		let C = [l[0] + j[0], l[1] + j[1]], w = f[0] - l[0], E = f[1] - l[1], D = Math.hypot(w, E), O = o.length || Math.hypot(...it(a.to, a.from)), k = D > 1e-6 ? Math.atan2(E, w) / c : h(r[a.index]), A = o.parent, N = A >= 0 ? le.get(A) ?? r[A] : void 0, ee = A >= 0 ? ce.get(A) ?? r[A] : void 0;
		if (N && ee) {
			let e = p(d(N), C);
			if (n.bx[a.index] = e[0] - o.x, n.by[a.index] = e[1] - o.y, o.inheritRotation && o.inheritScale) {
				let e = o.scaleX * n.bsx[a.index] < 0 ? -1 : 1, t = m(d(ee), [e * Math.cos(k * c), e * Math.sin(k * c)]);
				n.brot[a.index] = y(b(t) - o.rotation);
			} else n.brot[a.index] = y(k - (o.inheritRotation ? h(ee) : 0) - o.rotation);
		} else n.bx[a.index] = C[0] - o.x, n.by[a.index] = C[1] - o.y, n.brot[a.index] = y(k - o.rotation);
		let P = jr(o, ee, Ar(o, n.bx[a.index], n.by[a.index], n.brot[a.index], n.bsx[a.index], n.bsy[a.index], 0), o.rotation + n.brot[a.index]), F = [
			P[0],
			P[1],
			P[2],
			P[3],
			C[0],
			C[1]
		], te = Math.hypot(F[0], F[1]) || 1, ne = O > 1e-6 && ae.has(a.index) ? v(D / (O * te), .1, 20) : 1;
		n.bsq[a.index] = ne - 1;
		let re = 1, z = 0, de = 1;
		if (R.has(a.index)) {
			let e = ot(a.from, g, _), n = ot(a.to, g, _), r = (n[0] - e[0]) * S, o = (n[1] - e[1]) * S, s = Math.hypot(r, o);
			s > 1e-6 && (re = v(D / s, .1, 1.5)), Math.abs(re - 1) < 1e-9 && (re = 1);
			let c = t.across.get(a.index);
			if (c && s > 1e-6 && D > 1e-6) {
				let e = ot(c, g, _), t = ot($e(T[i], c), g, _), n = F[0] * F[3] - F[1] * F[2] < 0 ? -1 : 1, a = r / s, l = o / s, u = w / D, d = E / D, f = e[0] * a + e[1] * l, p = n * (-e[0] * l + e[1] * a), m = t[0] * u + t[1] * d, h = n * (-t[0] * d + t[1] * u), y = v((Math.abs(p) - .15) / .35, 0, 1), b = y * y * (3 - 2 * y);
				b > 0 && (de = 1 + b * (v(h / p, .6, 1.3) - 1), z = b * v((m - re * f) / p, -.9, .9), Math.abs(de - 1) < 1e-9 && (de = 1), Math.abs(z) < 1e-9 && (z = 0));
			}
		}
		if (n.bfs[a.index] = re - 1, n.bfk[a.index] = z, n.bfw[a.index] = de - 1, ce.set(a.index, F), le.set(a.index, ne === 1 && re === 1 && z === 0 && de === 1 ? F : u(F, [
			ne * re,
			0,
			z,
			de / ne,
			0,
			0
		])), R.has(a.index) && D > 1e-6) {
			let e = ot(a.from, g, _), t = ot(a.to, g, _), n = t[0] - e[0], r = t[1] - e[1];
			if (Math.hypot(n, r) > 1e-6) {
				let e = le.get(a.index), t = Math.atan2(r, n) - Math.atan2(E, w), o = Math.cos(t), s = Math.sin(t), c = F[0] * F[3] - F[1] * F[2];
				if (Math.abs(c) > 1e-12) {
					let t = F[3] / c, n = -F[1] / c, r = -F[2] / c, a = F[0] / c, l = e[0] * t + e[2] * n, u = e[1] * t + e[3] * n, d = e[0] * r + e[2] * a, f = e[1] * r + e[3] * a;
					(ue ??= /* @__PURE__ */ new Map()).set(i, {
						o: C,
						A: [
							l * o - d * s,
							u * o - f * s,
							l * s + d * o,
							u * s + f * o
						]
					});
				}
			}
		}
	}
	return {
		depth: I,
		tipDepth: L,
		tipView: ie,
		pos: se,
		rot: T,
		yaw: g,
		pitch: _,
		off: j,
		sideIk: C,
		ik3d: ee,
		face: ne,
		...S === 1 ? {} : { k: S },
		...ue ? { drawn: ue } : {}
	};
}
function dt(e, t, n, r) {
	let i = Math.cos(n), a = Math.sin(n), o = Math.cos(r), s = Math.sin(r), c = e[1] * s + t * o;
	return [
		e[0] * i - c * a,
		e[1] * o - t * s,
		e[0] * a + c * i
	];
}
var ft = (e, t, n) => [
	e[0] + (t[0] - e[0]) * n,
	e[1] + (t[1] - e[1]) * n,
	e[2] + (t[2] - e[2]) * n
], pt = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2];
function mt(e, t, n, r, i, a) {
	let o = e.bones[r], s = e.bones[i], c = n[r], l = n[i], u = it(at(n[i], $e(t[i], it(s.to, s.from))), c), d = Math.hypot(...u) || 1, f = [
		u[0] / d,
		u[1] / d,
		u[2] / d
	], p = it(l, c), m = pt(p, f), h = [
		p[0] - f[0] * m,
		p[1] - f[1] * m,
		p[2] - f[2] * m
	], g = Math.sign(o.from[0] - e.bones[0].from[0]), _ = $e(o.parent >= 0 ? t[e.byIndex.get(o.parent)] : et, Ft([
		g * .4,
		1,
		-.6
	])), v = Math.hypot(...it(s.from, o.from));
	return at(h, [
		_[0] * a * v,
		_[1] * a * v,
		_[2] * a * v
	]);
}
function ht(e, t) {
	let n = e;
	for (let e = 0; e < 4; e++) {
		let e = !1;
		for (let r of t) {
			let t = $e(It(r.r), it(n, r.c)), i = [
				t[0] / r.radii[0],
				t[1] / r.radii[1],
				t[2] / r.radii[2]
			], a = Math.hypot(...i);
			if (a >= st) continue;
			let o = a < 1e-9 ? [
				0,
				0,
				1
			] : Ft([
				i[0] / r.radii[0],
				i[1] / r.radii[1],
				i[2] / r.radii[2]
			]), s = [
				o[0] / r.radii[0],
				o[1] / r.radii[1],
				o[2] / r.radii[2]
			], c = pt(s, s), l = pt(i, s), u = pt(i, i) - ct * ct, d = (-l + Math.sqrt(Math.max(0, l * l - c * u))) / c;
			n = at(r.c, $e(r.r, [
				t[0] + o[0] * d,
				t[1] + o[1] * d,
				t[2] + o[2] * d
			])), e = !0;
		}
		if (!e) break;
	}
	return it(n, e);
}
var gt = .5, _t = [
	.25,
	.5,
	.75
], vt = [
	gt,
	.625,
	.75,
	.875,
	1
], yt = 2;
function bt(e, t, n, r, i, a) {
	if (!a.length) return;
	let o = n[r], s = n[i], l = e.bones[i], u = at(s, $e(t[i], it(l.to, l.from))), d = it(s, o), f = Math.hypot(...d);
	if (f < 1e-6) return;
	let p = [
		d[0] / f,
		d[1] / f,
		d[2] / f
	], m = (e) => {
		let t = Infinity;
		for (let n of vt) {
			let r = [
				o[0] + e[0] * f * n,
				o[1] + e[1] * f * n,
				o[2] + e[2] * f * n
			];
			for (let e of a) {
				let n = $e(It(e.r), it(r, e.c));
				t = Math.min(t, Math.hypot(n[0] / e.radii[0], n[1] / e.radii[1], n[2] / e.radii[2]));
			}
		}
		return t;
	};
	if (m(p) >= st) return;
	let h = [
		0,
		0,
		0
	];
	for (let e of vt) {
		let t = [
			o[0] + p[0] * f * e,
			o[1] + p[1] * f * e,
			o[2] + p[2] * f * e
		];
		for (let n of a) {
			let r = $e(It(n.r), it(t, n.c)), i = [
				r[0] / n.radii[0],
				r[1] / n.radii[1],
				r[2] / n.radii[2]
			], a = Math.hypot(...i);
			if (a >= st || a < 1e-9) continue;
			let o = Ft($e(n.r, [
				i[0] / n.radii[0],
				i[1] / n.radii[1],
				i[2] / n.radii[2]
			])), s = (st - a) * e, c = pt(o, p);
			h = at(h, [
				(o[0] - p[0] * c) * s,
				(o[1] - p[1] * c) * s,
				(o[2] - p[2] * c) * s
			]);
		}
	}
	if (Math.hypot(...h) < 1e-9) {
		let n = e.bones[r], i = $e(n.parent >= 0 ? t[e.byIndex.get(n.parent)] : et, [
			Math.sign(n.from[0] - e.bones[0].from[0]) || -1,
			0,
			0
		]), a = pt(i, p);
		h = [
			i[0] - p[0] * a,
			i[1] - p[1] * a,
			i[2] - p[2] * a
		], Math.hypot(...h) < 1e-9 && (h = Math.abs(p[2]) < .9 ? [
			0,
			0,
			1
		] : [
			1,
			0,
			0
		]);
	}
	let g = Ft(h), _ = (e) => [
		p[0] * Math.cos(e) + g[0] * Math.sin(e),
		p[1] * Math.cos(e) + g[1] * Math.sin(e),
		p[2] * Math.cos(e) + g[2] * Math.sin(e)
	], v = (e) => m(_(e)) >= ct, y = 0, b, x = 0, S = -Infinity;
	for (let e = yt; e <= 180.000000001; e += yt) {
		let t = e * c;
		if (!v(t)) {
			let e = m(_(t));
			e > S && ([x, S] = [t, e]), y = t;
			continue;
		}
		let n = t;
		for (let e = 0; e < 16; e++) {
			let e = (y + n) / 2;
			v(e) ? n = e : y = e;
		}
		b = n;
		break;
	}
	let C = b ?? x, w = Ft([
		p[1] * g[2] - p[2] * g[1],
		p[2] * g[0] - p[0] * g[2],
		p[0] * g[1] - p[1] * g[0]
	]), T = Math.cos(C), E = Math.sin(C), D = (e) => {
		let t = [
			w[1] * e[2] - w[2] * e[1],
			w[2] * e[0] - w[0] * e[2],
			w[0] * e[1] - w[1] * e[0]
		], n = pt(w, e) * (1 - T);
		return [
			e[0] * T + t[0] * E + w[0] * n,
			e[1] * T + t[1] * E + w[1] * n,
			e[2] * T + t[2] * E + w[2] * n
		];
	}, O = it(u, o), k = Math.hypot(...O) || 1, A = [
		O[0] / k,
		O[1] / k,
		O[2] / k
	], j = pt(d, A), M = [
		d[0] - A[0] * j,
		d[1] - A[1] * j,
		d[2] - A[2] * j
	], N = Math.hypot(...M) > .001 * f ? M : mt(e, t, n, r, i, .1);
	return {
		target: at(o, D(O)),
		pole: D(N)
	};
}
var xt = 1.1, St = 2, Ct = 30, wt = 45, Tt = 1080, Et = 36, Dt = .5, Ot = 3;
function kt(e, t, n, r, i, a, o, s) {
	let l = t.byIndex.get(a.upper), u = t.byIndex.get(a.lower), d = t.bones[l], f = t.bones[u], p = t.torsoGap, m = (e, t, n, r) => {
		let a = ot(at(i[n], $e(e, t)), o, s), c = 0, l = 0, u = 0;
		for (let t = 0; t < 3; t++) {
			let n = ot([
				e[t] * r[t],
				e[3 + t] * r[t],
				e[6 + t] * r[t]
			], o, s);
			c += n[0] * n[0], l += n[0] * n[1], u += n[1] * n[1];
		}
		let d = c * u - l * l || 1e-9, f = u / d, p = -l / d, m = c / d, h = Math.sqrt(f), g = p / h;
		return {
			c: a,
			w11: h,
			w12: g,
			w22: Math.sqrt(Math.max(1e-12, m - p * g))
		};
	}, h = t.torso.map((e) => {
		let n = t.byIndex.get(e.bone), i = r[n];
		return {
			grown: m(i, e.at, n, [
				e.radii[0] + p,
				e.radii[1] + p,
				e.radii[2] + p
			]),
			shrunk: m(i, e.at, n, [
				Math.max(1, e.radii[0] - p),
				Math.max(1, e.radii[1] - p),
				Math.max(1, e.radii[2] - p)
			])
		};
	}), g = (e, t) => {
		let n = t[0] - e.c[0], r = t[1] - e.c[1];
		return Math.hypot(e.w11 * n + e.w12 * r, e.w22 * r);
	}, _ = (e) => {
		let t = ot(e, o, s), n = h.every((e) => g(e.grown, t) >= 1), r = h.some((e) => g(e.shrunk, t) <= 1);
		return !n && !r;
	}, y = d.parent < 0 ? et : e.bones[d.index].inheritRotation ? r[t.byIndex.get(d.parent)] : r[0], b = n.brot[d.index], x = n.bspread[d.index], S = n.bturn[d.index] * c, C = Qe(Qe(nt(n.bturn[f.index] * c), rt(n.bspread[f.index] * c)), tt(n.brot[f.index] * c)), w = it(f.from, d.from), T = it(f.to, f.from), E = i[l], D = (t) => {
		let n = Qe(y, Qe(nt(S), Qe(rt(t * c), tt(b * c)))), i = at(E, $e(n, w)), a = at(i, $e(Qe(e.bones[f.index].inheritRotation ? n : r[0], C), T));
		return [
			ft(E, i, .5),
			i,
			ft(i, a, .5),
			ft(i, a, .9),
			ft(i, a, 1.15)
		];
	}, O = D(x);
	if (!(O[3][1] > O[1][1] + .25 * Math.hypot(...T))) return !1;
	let k = h.reduce((e, t) => e + t.grown.c[2], 0) / h.length;
	if (!(ot(O[0], o, s)[2] < k - 2 * p) || !O.some(_)) return !1;
	let A = (e) => !D(e).some(_), j = h.reduce((e, t) => e + t.grown.c[0], 0) / h.length, M = (e) => Math.abs(ot(D(e)[3], o, s)[0] - j), N = M(x + 1) >= M(x - 1) ? 1 : -1, ee = (e) => {
		let t = 0;
		for (let n = Dt; n <= 36.000000001; n += Dt) {
			if (!A(x + e * n)) {
				t = n;
				continue;
			}
			let r = n;
			for (let n = 0; n < 10; n++) {
				let n = (t + r) / 2;
				A(x + e * n) ? r = n : t = n;
			}
			return r;
		}
		return Infinity;
	}, P = ee(N), F = ee(-N);
	if (!Number.isFinite(P) || !Number.isFinite(F)) return !1;
	let te = P + F, ne = F / te, re = ne < .5 ? .5 * (2 * ne) ** Ot : 1 - .5 * (2 * (1 - ne)) ** Ot, I = v((Et - te) / (Et * .35), 0, 1), L = (re - ne) * te * I;
	return Math.abs(L) < 1e-6 ? !1 : (n.bspread[d.index] = x + N * L, !0);
}
function At(e, t, n, r, i, a, o, s, l, u) {
	let d = t.byIndex.get(a.upper), f = t.byIndex.get(a.lower), p = t.bones[d], m = t.bones[f], h = (e) => ot(e, o, s), g = t.torsoGap ?? 0, _ = a.keepOut.map((e) => {
		let n = t.keepOut[e], a = t.byIndex.get(n.bone), o = r[a], s = h(at(i[a], $e(o, n.at))), c = [
			n.radii[0] + g,
			n.radii[1] + g,
			n.radii[2] + g
		], l = 0, u = 0, d = 0, f = 0, p = 0;
		for (let e = 0; e < 3; e++) {
			let t = h([
				o[e] * c[e],
				o[3 + e] * c[e],
				o[6 + e] * c[e]
			]);
			l += t[0] * t[0], u += t[0] * t[1], d += t[1] * t[1], f += t[0] * t[2], p += t[1] * t[2];
		}
		let m = l * d - u * u || 1e-9, _ = d / m, v = -u / m, y = l / m, b = Math.sqrt(_), x = v / b;
		return {
			c: s,
			w11: b,
			w12: x,
			w22: Math.sqrt(Math.max(1e-12, y - v * x)),
			gx: _ * f + v * p,
			gy: v * f + y * p
		};
	});
	if (!_.length) return {
		way: 0,
		turn: [0, 0]
	};
	let b = p.parent < 0 ? et : e.bones[p.index].inheritRotation ? r[t.byIndex.get(p.parent)] : r[0], x = n.bturn[p.index] * c, S = Qe(Qe(nt(n.bturn[m.index] * c), rt(n.bspread[m.index] * c)), tt(n.brot[m.index] * c)), C = it(m.from, p.from), w = it(m.to, m.from), T = (t, n) => {
		let a = Qe(b, Qe(nt(x), Qe(rt(n * c), tt(t * c)))), o = at(i[d], $e(a, C));
		return {
			E: o,
			H: at(o, $e(Qe(e.bones[m.index].inheritRotation ? a : r[0], S), w))
		};
	}, E = ({ E: e, H: t }) => {
		let n = h(ft(i[d], e, gt)), r = h(e), a = h(t), o = h(ft(e, t, 1.2));
		return [
			[n, r],
			[r, a],
			[a, o]
		];
	}, D = (e, t) => t[2] - e.c[2] - e.gx * (t[0] - e.c[0]) - e.gy * (t[1] - e.c[1]), O = (e) => {
		let t = E(e);
		return _.flatMap((e) => t.map(([t, n], r) => r > 0 || D(e, t) > 0 || D(e, n) > 0));
	}, k = (e, t) => {
		let n = E(e), r = Infinity, i = 0;
		for (let e of _) for (let [a, [o, s]] of n.entries()) {
			let n = D(e, o), c = D(e, s), l = a > 0 || t?.[i];
			if (i++, l === !1 || l === void 0 && n <= 0 && c <= 0) continue;
			let u = l || n > 0 && c > 0 ? void 0 : n / (n - c), [d, f] = u === void 0 ? [0, 1] : n > 0 ? [0, u] : [u, 1], p = o[0] - e.c[0], m = o[1] - e.c[1], h = s[0] - e.c[0], g = s[1] - e.c[1], _ = [e.w11 * p + e.w12 * m, e.w22 * m], y = [e.w11 * (h - p) + e.w12 * (g - m), e.w22 * (g - m)], b = y[0] * y[0] + y[1] * y[1], x = b > 1e-12 ? v(-(_[0] * y[0] + _[1] * y[1]) / b, d, f) : d;
			r = Math.min(r, Math.hypot(_[0] + y[0] * x, _[1] + y[1] * x));
		}
		return r;
	}, A = n.brot[p.index], j = n.bspread[p.index], M = (e, t) => {
		let r = t;
		if (u) {
			let [e, n] = u.from.turn, i = Math.hypot(t[0] - e, t[1] - n);
			i > u.max && (r = [e + (t[0] - e) * u.max / i, n + (t[1] - n) * u.max / i]);
		}
		return n.brot[p.index] = A + r[0] * l, n.bspread[p.index] = j + r[1] * l, {
			way: (r[0] || r[1]) && (e || u?.from.way) || 0,
			turn: r
		};
	};
	if (k(T(A, j)) >= xt) return M(0, [0, 0]);
	let N = u?.from.way || void 0, ee = O(T(A, j)), P = (e, t) => {
		let n = 0;
		for (let r = St; r <= 135.000000001; r += St) {
			if (k(T(A + e * r, j + t * r), ee) < xt) {
				n = r;
				continue;
			}
			let i = r;
			for (let r = 0; r < 14; r++) {
				let r = (n + i) / 2;
				k(T(A + e * r, j + t * r), ee) >= xt ? i = r : n = r;
			}
			return i;
		}
	}, F = i[d], te = Math.sign(p.from[0] - t.bones[0].from[0]) || -1, ne = (e) => $e(It(b), it(e, F)), re = (e) => Math.atan2(e[2], -e[1]), I = (e) => Math.atan2(te * e[0], -e[1]), L = (e, t) => {
		let n = e ? re : I;
		return y((n(ne(T(A + e, j + t).H)) - n(ne(T(A - e, j - t).H))) / c) >= 0 ? 1 : -1;
	}, ie = Ft(it(T(A, j).H, F)), ae = /* @__PURE__ */ new Map(), R = (e) => {
		if (!ae.has(e)) {
			let [t, n] = Math.abs(e) === 1 ? [1, 0] : [0, 1], r = L(t, n) * Math.sign(e), i = P(t * r, n * r), a = A + t * r * (i ?? 0), o = j + n * r * (i ?? 0);
			ae.set(e, i === void 0 ? void 0 : {
				r: a,
				sp: o,
				cost: Math.acos(v(pt(Ft(it(T(a, o).H, F)), ie), -1, 1)) / c + (e === -1 ? Ct : 0)
			});
		}
		return ae.get(e);
	}, z;
	if (N) {
		let e = R(N), t = R(-N);
		e && !(t && t.cost + wt < e.cost) && (z = N);
	}
	let oe = Math.abs(Math.sin(o)) < .5;
	if (z === void 0) for (let e of oe ? [2, 1] : [1, 2]) {
		let t = R(e), n = R(-e);
		if (t || n) {
			z = t && (!n || t.cost <= n.cost) ? e : -e;
			break;
		}
	}
	if (z === void 0) return M(0, [0, 0]);
	let se = R(z);
	return M(z, [se.r - A, se.sp - j]);
}
var jt = (e, t) => e + 2 * Math.PI * Math.round((t - e) / (2 * Math.PI));
function Mt(e, t, n, r) {
	let i = Math.hypot(e, t);
	if (i < 1e-9) return [r];
	let a = Math.atan2(t, e), o = Math.acos(v(n / i, -1, 1));
	return [a + o, a - o];
}
function Nt(e, t, n, r, i, a, o, s, l) {
	let u = t.bones[a], d = t.bones[o], f = it(d.from, u.from), p = it(d.to, d.from), m = Math.hypot(...f), h = Math.hypot(...p);
	if (m < 1e-6 || h < 1e-6) return;
	let g = (n, i) => {
		let a = t.bones[n];
		return a.parent < 0 ? et : e.bones[a.index].inheritRotation ? i ?? r[t.byIndex.get(a.parent)] : r[0];
	}, _ = i[a], y = it(s, _), b = Math.hypot(...y), x = b > 1e-6 ? [
		y[0] / b,
		y[1] / b,
		y[2] / b
	] : Ft(it(at(i[o], $e(r[o], p)), _)), S = v(b, Math.abs(m - h) + .001, m + h - .001), C = pt(l, x), w = [
		l[0] - x[0] * C,
		l[1] - x[1] * C,
		l[2] - x[2] * C
	];
	Math.hypot(...w) < 1e-9 && (w = Math.abs(x[0]) < .9 ? [
		0,
		-x[2],
		x[1]
	] : [
		x[2],
		0,
		-x[0]
	]), w = Ft(w);
	let T = v((m * m + S * S - h * h) / (2 * m * S), -1, 1), E = Math.sqrt(1 - T * T), D = at(_, [
		m * (T * x[0] + E * w[0]),
		m * (T * x[1] + E * w[1]),
		m * (T * x[2] + E * w[2])
	]), O = at(_, [
		x[0] * S,
		x[1] * S,
		x[2] * S
	]), k = u.index, A = d.index, j = n.bturn[k] * c, M = n.brot[k] * c, N = n.bspread[k] * c, ee = g(a), P = $e(nt(-j), $e(It(ee), Ft(it(D, _)))), F = Ft(f), te = [M, N], ne = Infinity;
	for (let e of Mt(F[2], -F[1], P[2], M)) {
		let t = $e(tt(e), F), n = Math.hypot(t[0], t[1]) < 1e-9 || Math.hypot(P[0], P[1]) < 1e-9 ? N : Math.atan2(P[1], P[0]) - Math.atan2(t[1], t[0]), r = jt(e, M), i = jt(n, N), a = (r - M) ** 2 + (i - N) ** 2;
		a < ne && ([te, ne] = [[r, i], a]);
	}
	let re = Qe(ee, Qe(nt(j), Qe(rt(te[1]), tt(te[0])))), I = n.bspread[A] * c, L = n.brot[A] * c, ie = n.bturn[A] * c, ae = $e(It(g(o, re)), Ft(it(O, D))), R = Ft(p), z = Math.cos(I), oe = Math.sin(I), se = [L, ie];
	ne = Infinity;
	for (let e of Mt(z * R[1], z * R[2], ae[1] - oe * R[0], L)) {
		let t = $e(rt(I), $e(tt(e), R)), n = Math.hypot(t[0], t[2]) < 1e-9 || Math.hypot(ae[0], ae[2]) < 1e-9 ? ie : Math.atan2(-ae[2], ae[0]) - Math.atan2(-t[2], t[0]), r = jt(e, L), i = jt(n, ie), a = (r - L) ** 2 + (i - ie) ** 2;
		a < ne && ([se, ne] = [[r, i], a]);
	}
	return [
		te[0] / c,
		te[1] / c,
		se[0] / c,
		se[1] / c
	];
}
function Pt(e, t, n) {
	let r = t.body.map((e) => n.depth.get(e)).filter((e) => e !== void 0);
	if (!r.length || t.front === void 0 && t.back === void 0) return;
	let i = r.reduce((e, t) => e + t, 0) / r.length, a = /* @__PURE__ */ new Map();
	e.drawOrder.forEach((e, t) => a.set(e.index, t));
	let o = t.front === void 0 ? void 0 : a.get(t.front) - .5, s = t.back === void 0 ? void 0 : a.get(t.back) + .5, c = [];
	for (let [r, a] of t.chains.entries()) {
		let l = a.bones.map((e) => (a.tip ? n.tipDepth : n.depth).get(e)).filter((e) => e !== void 0);
		if (!l.length) continue;
		let u = Math.max(...l) - i, d = a.margin ?? 25, f = a.behind === void 0 ? void 0 : e.parts[a.behind], p = a.bones[a.bones.length - 1], m = n.tipView.get(p), h = f?.type === "solid" ? f.bodies.filter((e) => e.fill || !e.shapes.some((e) => (e.kind === "cone" ? [e.from.bone, e.to.bone] : [e.at.bone]).some((e) => a.bones.includes(e)))) : [];
		if (f?.type === "solid" && m && Ye(h, t, n, m[0], m[1]) > m[2] + 2) {
			s !== void 0 && c.push({
				parts: a.parts,
				slot: s,
				depth: -1e6
			});
			continue;
		}
		u > d && o !== void 0 ? c.push({
			parts: a.parts,
			slot: o,
			depth: 1e6 + r
		}) : u < -d && s !== void 0 && c.push({
			parts: a.parts,
			slot: s,
			depth: u
		});
	}
	if (c.sort((e, t) => e.depth - t.depth), c.forEach((e, t) => e.parts.forEach((n, r) => a.set(n, e.slot + t * .01 + r * 1e-4))), c.length > 0) return [...e.drawOrder].sort((e, t) => a.get(e.index) - a.get(t.index));
}
var Ft = (e) => {
	let t = Math.hypot(...e) || 1;
	return [
		e[0] / t,
		e[1] / t,
		e[2] / t
	];
}, It = (e) => [
	e[0],
	e[3],
	e[6],
	e[1],
	e[4],
	e[7],
	e[2],
	e[5],
	e[8]
], Lt = "script|foreignObject|iframe|object|embed|meta|link|base", Rt = RegExp(`<((?:[\\w-]+:)?(?:${Lt}))\\b(?:[^>"']|"[^"]*"|'[^']*')*?(?:\\/>|>[\\s\\S]*?<\\/\\1\\s*>)`, "gi"), zt = RegExp(`<\\/?(?:[\\w-]+:)?(?:${Lt})\\b(?:[^>"']|"[^"]*"|'[^']*')*>`, "gi"), Bt = /<([A-Za-z][\w:.-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/g, Vt = /(\s*)([^\s"'>/=]+)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s"'>]+))?/g, Ht = /(?:^|[\s/])on|href|src|script|&/i;
function Ut(e) {
	return e === void 0 ? "" : (e.startsWith("\"") || e.startsWith("'") ? e.slice(1, -1) : e).replace(/&#x([0-9a-f]+);?/gi, (e, t) => String.fromCodePoint(parseInt(t, 16) % 1114112)).replace(/&#(\d+);?/g, (e, t) => String.fromCodePoint(Number(t) % 1114112)).replace(/&colon;/gi, ":").replace(/&tab;|&newline;/gi, "").replace(/[\u0000- \u007f-\u009f]+/g, "").toLowerCase();
}
var Wt = (e) => /^(?:[\w-]+:)?(?:href|src)$/i.test(e), Gt = (e) => e.startsWith("#") || e.startsWith("data:image/"), Kt = (e) => /(?:java|vb)script:/.test(e);
function qt(e, t, n) {
	if (!Ht.test(n)) return e;
	let r = /^(?:[\w-]+:)?(?:set|animate)$/i.test(t) && [...n.matchAll(Vt)].some((e) => e[2].toLowerCase() === "attributename" && Wt(Ut(e[3]))), i = !1, a = n.replace(Vt, (e, t, n, a) => {
		let o = Ut(a), s = /^on/i.test(n) || Wt(n) && !Gt(o) || Kt(o) || r && /^(?:to|from|by|values)$/i.test(n);
		return s && (i = !0), s ? "" : e;
	});
	return i ? `<${t}${a}>` : e;
}
function Jt(e) {
	if (!e) return e;
	let t = e;
	for (let e = ""; e !== t;) e = t, t = t.replace(Rt, "");
	return t = t.replace(zt, ""), t.replace(Bt, (e, t, n) => qt(e, t, n));
}
//#endregion
//#region ../../../../../../private/tmp/pencil-anime-dependencies/node_modules/svg-pathdata/dist/SVGPathDataEncoder.js
var Yt = " ";
function Xt(e) {
	let t = "";
	Array.isArray(e) || (e = [e]);
	for (let n = 0; n < e.length; n++) {
		let r = e[n];
		if (r.type === B.CLOSE_PATH) t += "z";
		else if (r.type === B.HORIZ_LINE_TO) t += (r.relative ? "h" : "H") + r.x;
		else if (r.type === B.VERT_LINE_TO) t += (r.relative ? "v" : "V") + r.y;
		else if (r.type === B.MOVE_TO) t += (r.relative ? "m" : "M") + r.x + Yt + r.y;
		else if (r.type === B.LINE_TO) t += (r.relative ? "l" : "L") + r.x + Yt + r.y;
		else if (r.type === B.CURVE_TO) t += (r.relative ? "c" : "C") + r.x1 + Yt + r.y1 + Yt + r.x2 + Yt + r.y2 + Yt + r.x + Yt + r.y;
		else if (r.type === B.SMOOTH_CURVE_TO) t += (r.relative ? "s" : "S") + r.x2 + Yt + r.y2 + Yt + r.x + Yt + r.y;
		else if (r.type === B.QUAD_TO) t += (r.relative ? "q" : "Q") + r.x1 + Yt + r.y1 + Yt + r.x + Yt + r.y;
		else if (r.type === B.SMOOTH_QUAD_TO) t += (r.relative ? "t" : "T") + r.x + Yt + r.y;
		else if (r.type === B.ARC) t += (r.relative ? "a" : "A") + r.rX + Yt + r.rY + Yt + r.xRot + Yt + +r.lArcFlag + Yt + +r.sweepFlag + Yt + r.x + Yt + r.y;
		else throw Error(`Unexpected command type "${r?.type}" at index ${n}.`);
	}
	return t;
}
//#endregion
//#region ../../../../../../private/tmp/pencil-anime-dependencies/node_modules/svg-pathdata/dist/mathUtils.js
function Zt([e, t], n) {
	return [e * Math.cos(n) - t * Math.sin(n), e * Math.sin(n) + t * Math.cos(n)];
}
function Qt(...e) {
	for (let t = 0; t < e.length; t++) if (typeof e[t] != "number") throw Error(`assertNumbers arguments[${t}] is not a number. ${typeof e[t]} == typeof ${e[t]}`);
	return !0;
}
var $t = Math.PI;
function en(e, t, n) {
	e.lArcFlag = e.lArcFlag === 0 ? 0 : 1, e.sweepFlag = e.sweepFlag === 0 ? 0 : 1;
	let { rX: r, rY: i } = e, { x: a, y: o } = e;
	if (Math.abs(r) < 1e-10 || Math.abs(i) < 1e-10) {
		e.rX = 0, e.rY = 0, e.cX = (t + a) / 2, e.cY = (n + o) / 2, e.phi1 = 0, e.phi2 = 0;
		return;
	}
	r = Math.abs(e.rX), i = Math.abs(e.rY);
	let s = e.xRot / 180 * $t, [c, l] = Zt([(t - a) / 2, (n - o) / 2], -s), u = c ** 2 / r ** 2 + l ** 2 / i ** 2;
	1 < u && (r *= Math.sqrt(u), i *= Math.sqrt(u)), e.rX = r, e.rY = i;
	let d = r ** 2 * l ** 2 + i ** 2 * c ** 2, f = (e.lArcFlag === e.sweepFlag ? -1 : 1) * Math.sqrt(Math.max(0, (r ** 2 * i ** 2 - d) / d)), p = r * l / i * f, m = -i * c / r * f, h = Zt([p, m], s);
	e.cX = h[0] + (t + a) / 2, e.cY = h[1] + (n + o) / 2, e.phi1 = Math.atan2((l - m) / i, (c - p) / r), e.phi2 = Math.atan2((-l - m) / i, (-c - p) / r), e.sweepFlag === 0 && e.phi2 > e.phi1 && (e.phi2 -= 2 * $t), e.sweepFlag === 1 && e.phi2 < e.phi1 && (e.phi2 += 2 * $t), e.phi1 *= 180 / $t, e.phi2 *= 180 / $t;
}
function tn(e, t, n) {
	Qt(e, t, n);
	let r = e * e + t * t - n * n;
	if (0 > r) return [];
	if (r === 0) return [[e * n / (e * e + t * t), t * n / (e * e + t * t)]];
	let i = Math.sqrt(r);
	return [[(e * n + t * i) / (e * e + t * t), (t * n - e * i) / (e * e + t * t)], [(e * n - t * i) / (e * e + t * t), (t * n + e * i) / (e * e + t * t)]];
}
var nn = Math.PI / 180;
function rn(e, t, n) {
	return (1 - n) * e + n * t;
}
function an(e, t, n, r) {
	return e + Math.cos(r / 180 * $t) * t + Math.sin(r / 180 * $t) * n;
}
function on(e, t, n, r) {
	let i = 1e-6, a = t - e, o = n - t, s = r - n, c = 3 * a + 3 * s - 6 * o, l = (o - a) * 6, u = 3 * a;
	return Math.abs(c) < i ? Math.abs(l) < i ? [] : [-u / l] : cn(l / c, u / c, i);
}
function sn(e, t, n, r, i) {
	let a = 1 - i, o = a * a * a, s = 3 * a * a * i, c = 3 * a * i * i, l = i * i * i;
	return e * o + t * s + n * c + r * l;
}
function cn(e, t, n = 1e-6) {
	let r = e * e / 4 - t;
	if (r < -n) return [];
	if (r <= n) return [-e / 2];
	let i = Math.sqrt(r);
	return [-(e / 2) - i, -(e / 2) + i];
}
function ln(e, t, n) {
	e.cX || en(e, t, n);
	let r = e.xRot / 180 * $t;
	if (Math.abs(e.rX) < 1e-10 || Math.abs(e.rY) < 1e-10) return [{
		relative: e.relative,
		type: B.CURVE_TO,
		x1: t + (e.x - t) / 3,
		y1: n + (e.y - n) / 3,
		x2: t + 2 * (e.x - t) / 3,
		y2: n + 2 * (e.y - n) / 3,
		x: e.x,
		y: e.y
	}];
	let i = Math.min(e.phi1, e.phi2), a = Math.max(e.phi1, e.phi2) - i, o = Math.ceil(a / 90), s = Array(o), c = t, l = n, u = (t, n) => {
		let [i, a] = Zt([t * e.rX, n * e.rY], r);
		return [e.cX + i, e.cY + a];
	};
	for (let t = 0; t < o; t++) {
		let n = rn(e.phi1, e.phi2, t / o), r = rn(e.phi1, e.phi2, (t + 1) / o), i = r - n, a = 4 / 3 * Math.tan(i * nn / 4), d = Math.cos(n * nn) - a * Math.sin(n * nn), f = Math.sin(n * nn) + a * Math.cos(n * nn), p = Math.cos(r * nn), m = Math.sin(r * nn), h = p + a * m, g = m - a * p, _ = u(d, f), v = u(h, g), y = u(p, m), b = {
			relative: e.relative,
			type: B.CURVE_TO,
			x: y[0],
			y: y[1],
			x1: _[0],
			y1: _[1],
			x2: v[0],
			y2: v[1]
		};
		e.relative && (b.x1 -= c, b.y1 -= l, b.x2 -= c, b.y2 -= l, b.x -= c, b.y -= l), c = y[0], l = y[1], s[t] = b;
	}
	return s;
}
function un(e, t, n) {
	let r = t[0] - e[0], i = t[1] - e[1], a = n[0] - e[0], o = n[1] - e[1], s = r * o - i * a;
	if (!(Math.abs(s) < 1e-10)) return !1;
	let c = r * a + i * o, l = r * r + i * i, u = a * a + o * o;
	return 0 <= c && c <= u && l <= u;
}
//#endregion
//#region ../../../../../../private/tmp/pencil-anime-dependencies/node_modules/svg-pathdata/dist/transformers/remove_collinear.js
function dn(e) {
	if (e.length <= 2) return e;
	let t = [], n = e.map(Pn.INFO((e, t, n) => {
		let r = "relative" in e && e.relative;
		return ["x" in e ? e.x + (r ? t : 0) : t, "y" in e ? e.y + (r ? n : 0) : n];
	})), r = n[0];
	t.push(e[0]);
	for (let i = 1; i < e.length; i++) {
		let a = e[i], o = e[i + 1];
		if (i < e.length - 1 && o && a.type & B.LINE_COMMANDS && o.type & B.LINE_COMMANDS) {
			let e = n[i + 1];
			if (un(r, n[i], e)) {
				"relative" in o && o.relative && ("x" in o && (o.x = e[0] - r[0]), "y" in o && (o.y = e[1] - r[1]));
				continue;
			}
		}
		t.push(a), r = n[i];
	}
	return t;
}
//#endregion
//#region ../../../../../../private/tmp/pencil-anime-dependencies/node_modules/svg-pathdata/dist/transformers/reverse_path.js
function fn(e, t = !0) {
	if (e.length < 2) return e;
	let n = Pn.INFO((e, t, n) => ({
		...e,
		x: e.x ?? t,
		y: e.y ?? n,
		relative: e.relative ?? !1
	})), r = [], i = [];
	for (let a of e) {
		let e = n(a);
		e.type === B.MOVE_TO && i.length > 0 && (t ? r.push(...pn(i)) : r.unshift(...pn(i)), i = []), i.push(e);
	}
	return i.length > 0 && (t ? r.push(...pn(i)) : r.unshift(...pn(i))), r;
}
function pn(e) {
	let t = e[e.length - 1]?.type === B.CLOSE_PATH, n = t ? e.length - 2 : e.length - 1, r = [{
		type: B.MOVE_TO,
		relative: !1,
		x: e[n].x,
		y: e[n].y
	}];
	for (let t = n; t > 0; t--) {
		let n = e[t], i = e[t - 1];
		if (n.relative) throw Error("Relative command are not supported convert first with `toAbs()`");
		switch (n.type) {
			case B.HORIZ_LINE_TO:
				r.push({
					type: B.HORIZ_LINE_TO,
					relative: !1,
					x: i.x
				});
				break;
			case B.VERT_LINE_TO:
				r.push({
					type: B.VERT_LINE_TO,
					relative: !1,
					y: i.y
				});
				break;
			case B.LINE_TO:
			case B.MOVE_TO:
				r.push({
					type: B.LINE_TO,
					relative: !1,
					x: i.x,
					y: i.y
				});
				break;
			case B.CURVE_TO:
				r.push({
					type: B.CURVE_TO,
					relative: !1,
					x: i.x,
					y: i.y,
					x1: n.x2,
					y1: n.y2,
					x2: n.x1,
					y2: n.y1
				});
				break;
			case B.SMOOTH_CURVE_TO: throw Error("Unsupported command: S (smooth cubic bezier)");
			case B.SMOOTH_QUAD_TO: throw Error("Unsupported command: T (smooth quadratic bezier)");
			case B.ARC: throw Error("Unsupported command: A (arc)");
			case B.QUAD_TO: throw Error("Unsupported command: Q (quadratic bezier)");
		}
	}
	return t && r.push({ type: B.CLOSE_PATH }), r;
}
//#endregion
//#region ../../../../../../private/tmp/pencil-anime-dependencies/node_modules/svg-pathdata/dist/SVGPathDataTransformer.js
function mn(e = 0x9184e72a000) {
	Qt(e);
	function t(t) {
		return Math.round(t * e) / e;
	}
	return function(e) {
		return "x1" in e && e.x1 !== void 0 && (e.x1 = t(e.x1)), "y1" in e && e.y1 !== void 0 && (e.y1 = t(e.y1)), "x2" in e && e.x2 !== void 0 && (e.x2 = t(e.x2)), "y2" in e && e.y2 !== void 0 && (e.y2 = t(e.y2)), "x" in e && e.x !== void 0 && (e.x = t(e.x)), "y" in e && e.y !== void 0 && (e.y = t(e.y)), "rX" in e && e.rX !== void 0 && (e.rX = t(e.rX)), "rY" in e && e.rY !== void 0 && (e.rY = t(e.rY)), e;
	};
}
function hn() {
	return bn((e, t, n) => (e.relative &&= (e.x1 !== void 0 && (e.x1 += t), e.y1 !== void 0 && (e.y1 += n), e.x2 !== void 0 && (e.x2 += t), e.y2 !== void 0 && (e.y2 += n), e.x !== void 0 && (e.x += t), e.y !== void 0 && (e.y += n), !1), e));
}
function gn() {
	return bn((e, t, n) => (e.relative ||= (e.x1 !== void 0 && (e.x1 -= t), e.y1 !== void 0 && (e.y1 -= n), e.x2 !== void 0 && (e.x2 -= t), e.y2 !== void 0 && (e.y2 -= n), e.x !== void 0 && (e.x -= t), e.y !== void 0 && (e.y -= n), !0), e));
}
function _n(e = !0, t = !0, n = !0, r = !0) {
	return bn((i, a, o, s, c) => {
		if (isNaN(s) && !(i.type & B.MOVE_TO)) throw Error("path must start with moveto");
		if (t && i.type & B.HORIZ_LINE_TO && (i.type = B.LINE_TO, i.y = i.relative ? 0 : o), n && i.type & B.VERT_LINE_TO && (i.type = B.LINE_TO, i.x = i.relative ? 0 : a), e && i.type & B.CLOSE_PATH && (i.type = B.LINE_TO, i.x = i.relative ? s - a : s, i.y = i.relative ? c - o : c), i.type & B.ARC && (i.rX === 0 || i.rY === 0) && (i.type = B.LINE_TO, delete i.rX, delete i.rY, delete i.xRot, delete i.lArcFlag, delete i.sweepFlag), r && i.type & B.QUAD_TO && un([a, o], i.relative ? [a + i.x1, o + i.y1] : [i.x1, i.y1], i.relative ? [a + i.x, o + i.y] : [i.x, i.y]) && (i.type = B.LINE_TO, delete i.x1, delete i.y1), r && i.type & B.CURVE_TO) {
			let e = [a, o], t = i.relative ? [a + i.x1, o + i.y1] : [i.x1, i.y1], n = i.relative ? [a + i.x2, o + i.y2] : [i.x2, i.y2], r = i.relative ? [a + i.x, o + i.y] : [i.x, i.y];
			un(e, t, r) && un(e, n, r) && (i.type = B.LINE_TO, delete i.x1, delete i.y1, delete i.x2, delete i.y2);
		}
		return i;
	});
}
function vn() {
	let e = NaN, t = NaN, n = NaN, r = NaN;
	return bn((i, a, o) => (i.type & B.SMOOTH_CURVE_TO && (i.type = B.CURVE_TO, e = isNaN(e) ? a : e, t = isNaN(t) ? o : t, i.x1 = i.relative ? a - e : 2 * a - e, i.y1 = i.relative ? o - t : 2 * o - t), i.type & B.CURVE_TO ? (e = i.relative ? a + i.x2 : i.x2, t = i.relative ? o + i.y2 : i.y2) : (e = NaN, t = NaN), i.type & B.SMOOTH_QUAD_TO && (i.type = B.QUAD_TO, n = isNaN(n) ? a : n, r = isNaN(r) ? o : r, i.x1 = i.relative ? a - n : 2 * a - n, i.y1 = i.relative ? o - r : 2 * o - r), i.type & B.QUAD_TO ? (n = i.relative ? a + i.x1 : i.x1, r = i.relative ? o + i.y1 : i.y1) : (n = NaN, r = NaN), i));
}
function yn() {
	let e = NaN, t = NaN;
	return bn((n, r, i) => {
		if (n.type & B.SMOOTH_QUAD_TO && (n.type = B.QUAD_TO, e = isNaN(e) ? r : e, t = isNaN(t) ? i : t, n.x1 = n.relative ? r - e : 2 * r - e, n.y1 = n.relative ? i - t : 2 * i - t), n.type & B.QUAD_TO) {
			e = n.relative ? r + n.x1 : n.x1, t = n.relative ? i + n.y1 : n.y1;
			let a = n.x1, o = n.y1;
			n.type = B.CURVE_TO, n.x1 = ((n.relative ? 0 : r) + a * 2) / 3, n.y1 = ((n.relative ? 0 : i) + o * 2) / 3, n.x2 = (n.x + a * 2) / 3, n.y2 = (n.y + o * 2) / 3;
		} else e = NaN, t = NaN;
		return n;
	});
}
function bn(e) {
	let t = 0, n = 0, r = NaN, i = NaN;
	return function(a) {
		if (isNaN(r) && !(a.type & B.MOVE_TO)) throw Error("path must start with moveto");
		let o = e(a, t, n, r, i);
		return a.type & B.CLOSE_PATH && (t = r, n = i), "x" in a && a.x !== void 0 && (t = a.relative ? t + a.x : a.x), "y" in a && a.y !== void 0 && (n = a.relative ? n + a.y : a.y), a.type & B.MOVE_TO && (r = t, i = n), o;
	};
}
function xn(e = 0) {
	Qt(e);
	let t = NaN, n = NaN, r = NaN, i = NaN;
	return bn((a, o, s, c, l) => {
		let u = Math.abs, d = !1, f = 0, p = 0;
		if (a.type & B.SMOOTH_CURVE_TO && (f = isNaN(t) ? 0 : o - t, p = isNaN(n) ? 0 : s - n), a.type & (B.CURVE_TO | B.SMOOTH_CURVE_TO) ? (t = a.relative ? o + a.x2 : a.x2, n = a.relative ? s + a.y2 : a.y2) : (t = NaN, n = NaN), a.type & B.SMOOTH_QUAD_TO ? (r = isNaN(r) ? o : 2 * o - r, i = isNaN(i) ? s : 2 * s - i) : a.type & B.QUAD_TO ? (r = a.relative ? o + a.x1 : a.x1, i = a.relative ? s + a.y1 : a.y2) : (r = NaN, i = NaN), a.type & B.LINE_COMMANDS || a.type & B.ARC && (a.rX === 0 || a.rY === 0 || !a.lArcFlag) || a.type & B.CURVE_TO || a.type & B.SMOOTH_CURVE_TO || a.type & B.QUAD_TO || a.type & B.SMOOTH_QUAD_TO) {
			let t = a.x === void 0 ? 0 : a.relative ? a.x : a.x - o, n = a.y === void 0 ? 0 : a.relative ? a.y : a.y - s;
			f = isNaN(r) ? a.x1 === void 0 ? f : a.relative ? a.x : a.x1 - o : r - o, p = isNaN(i) ? a.y1 === void 0 ? p : a.relative ? a.y : a.y1 - s : i - s;
			let c = a.x2 === void 0 ? 0 : a.relative ? a.x : a.x2 - o, l = a.y2 === void 0 ? 0 : a.relative ? a.y : a.y2 - s;
			u(t) <= e && u(n) <= e && u(f) <= e && u(p) <= e && u(c) <= e && u(l) <= e && (d = !0);
		}
		return a.type & B.CLOSE_PATH && u(o - c) <= e && u(s - l) <= e && (d = !0), d ? [] : a;
	});
}
function Sn(e, t, n, r, i, a) {
	return Qt(e, t, n, r, i, a), bn((o, s, c, l) => {
		let u = o.x1, d = o.x2, f = o.relative && !isNaN(l), p = o.x === void 0 ? f ? 0 : s : o.x, m = o.y === void 0 ? f ? 0 : c : o.y;
		o.type & B.HORIZ_LINE_TO && t !== 0 && (o.type = B.LINE_TO, o.y = o.relative ? 0 : c), o.type & B.VERT_LINE_TO && n !== 0 && (o.type = B.LINE_TO, o.x = o.relative ? 0 : s), o.x !== void 0 && (o.x = o.x * e + m * n + (f ? 0 : i)), o.y !== void 0 && (o.y = p * t + o.y * r + (f ? 0 : a)), o.x1 !== void 0 && (o.x1 = o.x1 * e + o.y1 * n + (f ? 0 : i)), o.y1 !== void 0 && (o.y1 = u * t + o.y1 * r + (f ? 0 : a)), o.x2 !== void 0 && (o.x2 = o.x2 * e + o.y2 * n + (f ? 0 : i)), o.y2 !== void 0 && (o.y2 = d * t + o.y2 * r + (f ? 0 : a));
		function h(e) {
			return e * e;
		}
		let g = e * r - t * n;
		if (o.xRot !== void 0 && (e !== 1 || t !== 0 || n !== 0 || r !== 1)) if (g === 0) delete o.rX, delete o.rY, delete o.xRot, delete o.lArcFlag, delete o.sweepFlag, o.type = B.LINE_TO;
		else {
			let i = o.xRot * Math.PI / 180, a = Math.sin(i), s = Math.cos(i), c = 1 / h(o.rX), l = 1 / h(o.rY), u = h(s) * c + h(a) * l, d = 2 * a * s * (c - l), f = h(a) * c + h(s) * l, p = u * r * r - d * t * r + f * t * t, m = d * (e * r + t * n) - 2 * (u * n * r + f * e * t), _ = u * n * n - d * e * n + f * e * e, v = (Math.atan2(m, p - _) + Math.PI) % Math.PI / 2, y = Math.sin(v), b = Math.cos(v);
			o.rX = Math.abs(g) / Math.sqrt(p * h(b) + m * y * b + _ * h(y)), o.rY = Math.abs(g) / Math.sqrt(p * h(y) - m * y * b + _ * h(b)), o.xRot = v * 180 / Math.PI;
		}
		return o.sweepFlag !== void 0 && 0 > g && (o.sweepFlag = +!o.sweepFlag), o;
	});
}
function Cn(e, t = 0, n = 0) {
	Qt(e, t, n);
	let r = Math.sin(e), i = Math.cos(e);
	return Sn(i, r, -r, i, t - t * i + n * r, n - t * r - n * i);
}
function wn(e, t = 0) {
	return Qt(e, t), Sn(1, 0, 0, 1, e, t);
}
function Tn(e, t = e) {
	return Qt(e, t), Sn(e, 0, 0, t, 0, 0);
}
function En(e) {
	return Qt(e), Sn(1, 0, Math.tan(e), 1, 0, 0);
}
function Dn(e) {
	return Qt(e), Sn(1, Math.tan(e), 0, 1, 0, 0);
}
function On(e = 0) {
	return Qt(e), Sn(-1, 0, 0, 1, e, 0);
}
function kn(e = 0) {
	return Qt(e), Sn(1, 0, 0, -1, 0, e);
}
function An() {
	return bn((e, t, n) => B.ARC === e.type ? ln(e, e.relative ? 0 : t, e.relative ? 0 : n) : e);
}
function jn() {
	return bn((e, t, n) => (e.relative && (t = 0, n = 0), B.ARC === e.type && en(e, t, n), e));
}
function Mn() {
	return (e) => ({ ...e });
}
function Nn() {
	let e = Mn(), t = hn(), n = yn(), r = vn(), i = bn((a, o, s) => {
		let c = r(n(t(e(a))));
		function l(e) {
			e > i.maxX && (i.maxX = e), e < i.minX && (i.minX = e);
		}
		function u(e) {
			e > i.maxY && (i.maxY = e), e < i.minY && (i.minY = e);
		}
		if (c.type & B.DRAWING_COMMANDS && (l(o), u(s)), c.type & B.HORIZ_LINE_TO && l(c.x), c.type & B.VERT_LINE_TO && u(c.y), c.type & B.LINE_TO && (l(c.x), u(c.y)), c.type & B.CURVE_TO) {
			l(c.x), u(c.y);
			let e = on(o, c.x1, c.x2, c.x);
			for (let t of e) 0 < t && 1 > t && l(sn(o, c.x1, c.x2, c.x, t));
			let t = on(s, c.y1, c.y2, c.y);
			for (let e of t) 0 < e && 1 > e && u(sn(s, c.y1, c.y2, c.y, e));
		}
		if (c.type & B.ARC) {
			l(c.x), u(c.y), en(c, o, s);
			let e = c.xRot / 180 * Math.PI, t = Math.cos(e) * c.rX, n = Math.sin(e) * c.rX, r = -Math.sin(e) * c.rY, i = Math.cos(e) * c.rY, [a, d] = c.phi1 < c.phi2 ? [c.phi1, c.phi2] : -180 > c.phi2 ? [c.phi2 + 360, c.phi1 + 360] : [c.phi2, c.phi1], f = ([e, t]) => {
				let n = Math.atan2(t, e) * 180 / Math.PI;
				return n < a ? n + 360 : n;
			}, p = tn(r, -t, 0).map(f);
			for (let e of p) e > a && e < d && l(an(c.cX, t, r, e));
			let m = tn(i, -n, 0).map(f);
			for (let e of m) e > a && e < d && u(an(c.cY, n, i, e));
		}
		return a;
	});
	return i.minX = Infinity, i.maxX = -Infinity, i.minY = Infinity, i.maxY = -Infinity, i;
}
var Pn = {
	ROUND: mn,
	TO_ABS: hn,
	TO_REL: gn,
	NORMALIZE_HVZ: _n,
	NORMALIZE_ST: vn,
	QT_TO_C: yn,
	INFO: bn,
	SANITIZE: xn,
	MATRIX: Sn,
	ROTATE: Cn,
	TRANSLATE: wn,
	SCALE: Tn,
	SKEW_X: En,
	SKEW_Y: Dn,
	X_AXIS_SYMMETRY: On,
	Y_AXIS_SYMMETRY: kn,
	A_TO_C: An,
	ANNOTATE_ARCS: jn,
	CLONE: Mn,
	CALCULATE_BOUNDS: Nn,
	REVERSE_PATH: fn,
	REMOVE_COLLINEAR: dn
}, Fn = class {
	round(e) {
		return this.transform(Pn.ROUND(e));
	}
	toAbs() {
		return this.transform(Pn.TO_ABS());
	}
	toRel() {
		return this.transform(Pn.TO_REL());
	}
	normalizeHVZ(e, t, n) {
		return this.transform(Pn.NORMALIZE_HVZ(e, t, n));
	}
	normalizeST() {
		return this.transform(Pn.NORMALIZE_ST());
	}
	qtToC() {
		return this.transform(Pn.QT_TO_C());
	}
	aToC() {
		return this.transform(Pn.A_TO_C());
	}
	sanitize(e) {
		return this.transform(Pn.SANITIZE(e));
	}
	translate(e, t) {
		return this.transform(Pn.TRANSLATE(e, t));
	}
	scale(e, t) {
		return this.transform(Pn.SCALE(e, t));
	}
	rotate(e, t, n) {
		return this.transform(Pn.ROTATE(e, t, n));
	}
	matrix(e, t, n, r, i, a) {
		return this.transform(Pn.MATRIX(e, t, n, r, i, a));
	}
	skewX(e) {
		return this.transform(Pn.SKEW_X(e));
	}
	skewY(e) {
		return this.transform(Pn.SKEW_Y(e));
	}
	xSymmetry(e) {
		return this.transform(Pn.X_AXIS_SYMMETRY(e));
	}
	ySymmetry(e) {
		return this.transform(Pn.Y_AXIS_SYMMETRY(e));
	}
	annotateArcs() {
		return this.transform(Pn.ANNOTATE_ARCS());
	}
}, In = (e) => e === " " || e === "	" || e === "\r" || e === "\n", Ln = (e) => 48 <= e.charCodeAt(0) && e.charCodeAt(0) <= 57, Rn = class extends Fn {
	curNumber = "";
	curCommandType = -1;
	curCommandRelative = !1;
	canParseCommandOrComma = !0;
	curNumberHasExp = !1;
	curNumberHasExpDigits = !1;
	curNumberHasDecimal = !1;
	curArgs = [];
	finish(e = []) {
		if (this.parse(" ", e), this.curArgs.length !== 0 || !this.canParseCommandOrComma) throw SyntaxError("Unterminated command at the path end.");
		return e;
	}
	parse(e, t = []) {
		let n = (e) => {
			t.push(e), this.curArgs.length = 0, this.canParseCommandOrComma = !0;
		};
		for (let r = 0; r < e.length; r++) {
			let i = e[r], a = this.curCommandType === B.ARC && (this.curArgs.length === 3 || this.curArgs.length === 4) && this.curNumber.length === 1 && (this.curNumber === "0" || this.curNumber === "1"), o = Ln(i) && (this.curNumber === "0" && i === "0" || a);
			if (Ln(i) && !o) {
				this.curNumber += i, this.curNumberHasExpDigits = this.curNumberHasExp;
				continue;
			}
			if (i === "e" || i === "E") {
				this.curNumber += i, this.curNumberHasExp = !0;
				continue;
			}
			if ((i === "-" || i === "+") && this.curNumberHasExp && !this.curNumberHasExpDigits) {
				this.curNumber += i;
				continue;
			}
			if (i === "." && !this.curNumberHasExp && !this.curNumberHasDecimal && !a) {
				this.curNumber += i, this.curNumberHasDecimal = !0;
				continue;
			}
			if (this.curNumber && this.curCommandType !== -1) {
				let e = Number(this.curNumber);
				if (isNaN(e)) throw SyntaxError(`Invalid number ending at ${r}`);
				if (this.curCommandType === B.ARC) {
					if (this.curArgs.length === 0 || this.curArgs.length === 1) {
						if (0 > e) throw SyntaxError(`Expected positive number, got "${e}" at index "${r}"`);
					} else if ((this.curArgs.length === 3 || this.curArgs.length === 4) && this.curNumber !== "0" && this.curNumber !== "1") throw SyntaxError(`Expected a flag, got "${this.curNumber}" at index "${r}"`);
				}
				this.curArgs.push(e), this.curArgs.length === zn[this.curCommandType] && (B.HORIZ_LINE_TO === this.curCommandType ? n({
					type: B.HORIZ_LINE_TO,
					relative: this.curCommandRelative,
					x: e
				}) : B.VERT_LINE_TO === this.curCommandType ? n({
					type: B.VERT_LINE_TO,
					relative: this.curCommandRelative,
					y: e
				}) : this.curCommandType === B.MOVE_TO || this.curCommandType === B.LINE_TO || this.curCommandType === B.SMOOTH_QUAD_TO ? (n({
					type: this.curCommandType,
					relative: this.curCommandRelative,
					x: this.curArgs[0],
					y: this.curArgs[1]
				}), B.MOVE_TO === this.curCommandType && (this.curCommandType = B.LINE_TO)) : this.curCommandType === B.CURVE_TO ? n({
					type: B.CURVE_TO,
					relative: this.curCommandRelative,
					x1: this.curArgs[0],
					y1: this.curArgs[1],
					x2: this.curArgs[2],
					y2: this.curArgs[3],
					x: this.curArgs[4],
					y: this.curArgs[5]
				}) : this.curCommandType === B.SMOOTH_CURVE_TO ? n({
					type: B.SMOOTH_CURVE_TO,
					relative: this.curCommandRelative,
					x2: this.curArgs[0],
					y2: this.curArgs[1],
					x: this.curArgs[2],
					y: this.curArgs[3]
				}) : this.curCommandType === B.QUAD_TO ? n({
					type: B.QUAD_TO,
					relative: this.curCommandRelative,
					x1: this.curArgs[0],
					y1: this.curArgs[1],
					x: this.curArgs[2],
					y: this.curArgs[3]
				}) : this.curCommandType === B.ARC && n({
					type: B.ARC,
					relative: this.curCommandRelative,
					rX: this.curArgs[0],
					rY: this.curArgs[1],
					xRot: this.curArgs[2],
					lArcFlag: this.curArgs[3],
					sweepFlag: this.curArgs[4],
					x: this.curArgs[5],
					y: this.curArgs[6]
				})), this.curNumber = "", this.curNumberHasExpDigits = !1, this.curNumberHasExp = !1, this.curNumberHasDecimal = !1, this.canParseCommandOrComma = !0;
			}
			if (!In(i)) {
				if (i === "," && this.canParseCommandOrComma) {
					this.canParseCommandOrComma = !1;
					continue;
				}
				if (i === "+" || i === "-" || i === ".") {
					this.curNumber = i, this.curNumberHasDecimal = i === ".";
					continue;
				}
				if (o) {
					this.curNumber = i, this.curNumberHasDecimal = !1;
					continue;
				}
				if (this.curArgs.length !== 0) throw SyntaxError(`Unterminated command at index ${r}.`);
				if (!this.canParseCommandOrComma) throw SyntaxError(`Unexpected character "${i}" at index ${r}. Command cannot follow comma`);
				if (this.canParseCommandOrComma = !1, i === "z" || i === "Z") {
					t.push({ type: B.CLOSE_PATH }), this.canParseCommandOrComma = !0, this.curCommandType = -1;
					continue;
				} else if (i === "h" || i === "H") this.curCommandType = B.HORIZ_LINE_TO, this.curCommandRelative = i === "h";
				else if (i === "v" || i === "V") this.curCommandType = B.VERT_LINE_TO, this.curCommandRelative = i === "v";
				else if (i === "m" || i === "M") this.curCommandType = B.MOVE_TO, this.curCommandRelative = i === "m";
				else if (i === "l" || i === "L") this.curCommandType = B.LINE_TO, this.curCommandRelative = i === "l";
				else if (i === "c" || i === "C") this.curCommandType = B.CURVE_TO, this.curCommandRelative = i === "c";
				else if (i === "s" || i === "S") this.curCommandType = B.SMOOTH_CURVE_TO, this.curCommandRelative = i === "s";
				else if (i === "q" || i === "Q") this.curCommandType = B.QUAD_TO, this.curCommandRelative = i === "q";
				else if (i === "t" || i === "T") this.curCommandType = B.SMOOTH_QUAD_TO, this.curCommandRelative = i === "t";
				else if (i === "a" || i === "A") this.curCommandType = B.ARC, this.curCommandRelative = i === "a";
				else throw SyntaxError(`Unexpected character "${i}" at index ${r}.`);
			}
		}
		return t;
	}
	transform(e) {
		return Object.create(this, { parse: { value(t, n = []) {
			let r = Object.getPrototypeOf(this).parse.call(this, t);
			for (let t of r) {
				let r = e(t);
				Array.isArray(r) ? n.push(...r) : n.push(r);
			}
			return n;
		} } });
	}
}, B = class e extends Fn {
	commands;
	constructor(t) {
		super(), typeof t == "string" ? this.commands = e.parse(t) : this.commands = t;
	}
	encode() {
		return e.encode(this.commands);
	}
	getBounds() {
		let e = Pn.CALCULATE_BOUNDS();
		return this.transform(e), e;
	}
	transform(e) {
		let t = [];
		for (let n of this.commands) {
			let r = e(n);
			Array.isArray(r) ? t.push(...r) : t.push(r);
		}
		return this.commands = t, this;
	}
	reverse(e = !0) {
		return this.commands = Pn.REVERSE_PATH(this.commands, e), this;
	}
	removeCollinear() {
		return this.commands = Pn.REMOVE_COLLINEAR(this.commands), this;
	}
	static encode(e) {
		return Xt(e);
	}
	static parse(e) {
		let t = new Rn(), n = [];
		return t.parse(e, n), t.finish(n), n;
	}
	static CLOSE_PATH = 1;
	static MOVE_TO = 2;
	static HORIZ_LINE_TO = 4;
	static VERT_LINE_TO = 8;
	static LINE_TO = 16;
	static CURVE_TO = 32;
	static SMOOTH_CURVE_TO = 64;
	static QUAD_TO = 128;
	static SMOOTH_QUAD_TO = 256;
	static ARC = 512;
	static LINE_COMMANDS = e.LINE_TO | e.HORIZ_LINE_TO | e.VERT_LINE_TO;
	static DRAWING_COMMANDS = e.HORIZ_LINE_TO | e.VERT_LINE_TO | e.LINE_TO | e.CURVE_TO | e.SMOOTH_CURVE_TO | e.QUAD_TO | e.SMOOTH_QUAD_TO | e.ARC;
}, zn = {
	[B.MOVE_TO]: 2,
	[B.LINE_TO]: 2,
	[B.HORIZ_LINE_TO]: 1,
	[B.VERT_LINE_TO]: 1,
	[B.CLOSE_PATH]: 0,
	[B.QUAD_TO]: 4,
	[B.SMOOTH_QUAD_TO]: 2,
	[B.CURVE_TO]: 6,
	[B.SMOOTH_CURVE_TO]: 4,
	[B.ARC]: 7
};
//#endregion
//#region ../../../../../../private/tmp/pencil-animestudio-source/packages/core/src/paths.ts
function Bn(e) {
	let t = new B(e).toAbs().normalizeHVZ(!1).normalizeST().qtToC().aToC(), n = [], r = null, i = [0, 0], a = () => {
		if (!r) throw Error("Path must start with M");
		return r.closed && (r = {
			start: [i[0], i[1]],
			segments: [],
			closed: !1
		}, n.push(r)), r;
	};
	for (let e of t.commands) switch (e.type) {
		case B.MOVE_TO:
			r = {
				start: [e.x, e.y],
				segments: [],
				closed: !1
			}, n.push(r), i = [e.x, e.y];
			break;
		case B.LINE_TO: {
			let t = a(), n = [e.x, e.y];
			t.segments.push([
				[_(i[0], n[0], 1 / 3), _(i[1], n[1], 1 / 3)],
				[_(i[0], n[0], 2 / 3), _(i[1], n[1], 2 / 3)],
				n
			]), i = n;
			break;
		}
		case B.CURVE_TO: {
			let t = a(), n = [e.x, e.y];
			t.segments.push([
				[e.x1, e.y1],
				[e.x2, e.y2],
				n
			]), i = n;
			break;
		}
		case B.CLOSE_PATH:
			r && (r.closed = !0, i = r.start);
			break;
		default: throw Error(`Unsupported path command type ${e.type}`);
	}
	return n;
}
function Vn(e) {
	let t = [];
	for (let n of e) {
		t.push(n.start);
		for (let e of n.segments) t.push(e[0], e[1], e[2]);
	}
	return t;
}
function Hn(e, t) {
	let n = 0;
	return e.map((e) => ({
		start: t[n++],
		segments: e.segments.map(() => [
			t[n++],
			t[n++],
			t[n++]
		]),
		closed: e.closed
	}));
}
function Un(e) {
	let t = "";
	for (let n of e) {
		t += `M${j(n.start[0])} ${j(n.start[1])}`;
		for (let [e, r, i] of n.segments) t += `C${j(e[0])} ${j(e[1])} ${j(r[0])} ${j(r[1])} ${j(i[0])} ${j(i[1])}`;
		n.closed && (t += "Z");
	}
	return t;
}
function Wn(e, t) {
	let [n, r, i] = t, a = (e, t) => [(e[0] + t[0]) / 2, (e[1] + t[1]) / 2], o = a(e, n), s = a(n, r), c = a(r, i), l = a(o, s), u = a(s, c);
	return [[
		o,
		l,
		a(l, u)
	], [
		u,
		c,
		i
	]];
}
var Gn = (e, t) => Math.hypot(t[0][0] - e[0], t[0][1] - e[1]) + Math.hypot(t[1][0] - t[0][0], t[1][1] - t[0][1]) + Math.hypot(t[2][0] - t[1][0], t[2][1] - t[1][1]);
function Kn(e, t) {
	let n = [...e.segments];
	for (; n.length < t;) {
		let t = 0, r = -1;
		for (let i = 0; i < n.length; i++) {
			let a = Gn(i === 0 ? e.start : n[i - 1][2], n[i]);
			a > t && (t = a, r = i);
		}
		if (r < 0) {
			let t = n.length ? n[n.length - 1][2] : e.start;
			n.push([
				t,
				t,
				t
			]);
			continue;
		}
		let [i, a] = Wn(r === 0 ? e.start : n[r - 1][2], n[r]);
		n.splice(r, 1, i, a);
	}
	return {
		start: e.start,
		segments: n,
		closed: e.closed
	};
}
function qn(e) {
	let t = e[0].length;
	for (let n of e) if (n.length !== t) throw Error(`Morph shapes must have the same number of subpaths (${t} vs ${n.length})`);
	return e.map((t) => t.map((t, n) => Kn(t, Math.max(...e.map((e) => e[n].segments.length)))));
}
function Jn(e, t, n, r, i, a) {
	let o = i * i, s = o * i, c = [0, 0];
	for (let l = 0; l < 2; l++) {
		let u = (n[l] - e[l]) / 2 * a, d = (r[l] - t[l]) / 2 * a;
		c[l] = (2 * s - 3 * o + 1) * t[l] + (s - 2 * o + i) * u + (-2 * s + 3 * o) * n[l] + (s - o) * d;
	}
	return c;
}
function Yn(e, t, n = 10) {
	if (e.length < 2) return e.slice();
	let r = [e[0]];
	for (let i = 0; i < e.length - 1; i++) {
		let a = e[Math.max(0, i - 1)], o = e[i], s = e[i + 1], c = e[Math.min(e.length - 1, i + 2)];
		for (let e = 1; e <= n; e++) r.push(Jn(a, o, s, c, e / n, t));
	}
	return r;
}
function Xn(e, t, n, r) {
	let i = Yn(e, r, 10);
	if (i.length < 2) return "";
	let a = i.length, o = [], s = [], c = (e) => {
		let n = e / (a - 1) * (t.length - 1), r = Math.min(t.length - 2, Math.floor(n));
		return t.length === 1 ? t[0] / 2 : _(t[r], t[r + 1], n - r) / 2;
	};
	for (let e = 0; e < a; e++) {
		let t = i[Math.max(0, e - 1)], n = i[Math.min(a - 1, e + 1)], r = T(x(n, t));
		r[0] === 0 && r[1] === 0 && (r = [1, 0]);
		let l = [-r[1], r[0]], u = c(e);
		o.push(S(i[e], C(l, u))), s.push(S(i[e], C(l, -u)));
	}
	let l = (e) => `${j(e[0])} ${j(e[1])}`, u = `M${l(o[0])}`;
	for (let e = 1; e < a; e++) u += `L${l(o[e])}`;
	let d = c(a - 1);
	u += n === "round" ? `A${j(d)} ${j(d)} 0 0 0 ${l(s[a - 1])}` : `L${l(s[a - 1])}`;
	for (let e = a - 2; e >= 0; e--) u += `L${l(s[e])}`;
	let f = c(0);
	return u += n === "round" ? `A${j(f)} ${j(f)} 0 0 0 ${l(o[0])}` : "", u + "Z";
}
function Zn(e) {
	let t, n = (e, n) => {
		!Number.isFinite(e) || !Number.isFinite(n) || (t = t ? [
			Math.min(t[0], e),
			Math.min(t[1], n),
			Math.max(t[2], e),
			Math.max(t[3], n)
		] : [
			e,
			n,
			e,
			n
		]);
	};
	for (let t of e.matchAll(/<(path|rect|circle|ellipse|line|polygon|polyline)\b([^>]*)>/g)) {
		let e = t[2], r = (t) => RegExp(`(?:^|\\s)${t}\\s*=\\s*["']([^"']*)["']`).exec(e)?.[1], i = (e, t = 0) => {
			let n = r(e);
			return n === void 0 ? t : Number.parseFloat(n);
		};
		switch (t[1]) {
			case "path": {
				let e = r("d");
				if (!e) break;
				try {
					for (let t of Vn(Bn(e))) n(t[0], t[1]);
				} catch {}
				break;
			}
			case "rect": {
				let e = i("x"), t = i("y");
				n(e, t), n(e + i("width"), t + i("height"));
				break;
			}
			case "circle":
			case "ellipse": {
				let e = i("cx"), r = i("cy"), a = t[1] === "circle" ? i("r") : i("rx", i("ry")), o = t[1] === "circle" ? i("r") : i("ry", i("rx"));
				n(e - a, r - o), n(e + a, r + o);
				break;
			}
			case "line":
				n(i("x1"), i("y1")), n(i("x2"), i("y2"));
				break;
			default: {
				let e = (r("points") ?? "").trim().split(/[\s,]+/).map(Number);
				for (let t = 0; t + 1 < e.length; t += 2) n(e[t], e[t + 1]);
			}
		}
	}
	return t;
}
//#endregion
//#region ../../../../../../private/tmp/pencil-animestudio-source/packages/core/src/deform.ts
var Qn = 16;
function $n(e, t) {
	let n = /* @__PURE__ */ new Set();
	return (e.deformers ?? []).map((e, r) => {
		let i = `deformers[${r}] (${e.id})`;
		n.has(e.id) && t.fail(`duplicate deformer id "${e.id}"`, i), n.add(e.id);
		let a = {
			id: e.id,
			index: r,
			parts: e.parts.map((e) => t.partRef(e, i)),
			bone: t.boneRef(e.bone, i),
			channels: ["mix"],
			defaults: [e.mix ?? 1]
		}, o = (e, t) => Math.hypot(t[0] - e[0], t[1] - e[1]);
		switch (e.type) {
			case "lattice": {
				let { cols: n, rows: r, box: o } = e, s = [];
				for (let e = 0; e < r; e++) for (let t = 0; t < n; t++) s.push([o[0] + o[2] * t / (n - 1), o[1] + o[3] * e / (r - 1)]);
				let c = s.map(() => -1);
				for (let [n, r] of Object.entries(e.bind ?? {})) {
					let e = Number(n);
					(!Number.isInteger(e) || e < 0 || e >= s.length) && t.fail(`bind: point "${n}" is not a control point index (0..${s.length - 1}, row-major)`, i), c[e] = t.boneRef(r, `${i}.bind.${n}`);
				}
				return s.forEach((e, t) => a.channels.push(`points.${t}.x`, `points.${t}.y`)), {
					...a,
					defaults: [...a.defaults, ...s.flatMap(() => [0, 0])],
					type: "lattice",
					box: o,
					cols: n,
					rows: r,
					interpolation: e.interpolation ?? "bezier",
					rest: s,
					bind: c,
					subdivide: e.subdivide ?? Math.min(o[2] / (n - 1), o[3] / (r - 1)) / 3
				};
			}
			case "bend": {
				let n = o(e.from, e.to);
				return n < 1e-6 && t.fail("bend: from and to must differ", i), {
					...a,
					channels: [...a.channels, "angle"],
					defaults: [...a.defaults, e.angle ?? 0],
					type: "bend",
					from: e.from,
					to: e.to,
					subdivide: e.subdivide ?? n / 10
				};
			}
			case "bulge": return {
				...a,
				channels: [...a.channels, "amount"],
				defaults: [...a.defaults, e.amount ?? 0],
				type: "bulge",
				center: e.center,
				radius: e.radius,
				subdivide: e.subdivide ?? e.radius / 4
			};
			case "squash": {
				let n = o(e.from, e.to);
				return n < 1e-6 && t.fail("squash: from and to must differ", i), {
					...a,
					channels: [
						...a.channels,
						"amount",
						"taper"
					],
					defaults: [
						...a.defaults,
						e.amount ?? 0,
						e.taper ?? 0
					],
					type: "squash",
					from: e.from,
					to: e.to,
					subdivide: e.subdivide ?? n / 6
				};
			}
			case "curve": {
				let n = e.points.map((e) => e.at), r = e.points.map((e, n) => e.bone === void 0 ? -1 : t.boneRef(e.bone, `${i}.points[${n}]`)), s = Yn(n, 1, Qn), c = 0;
				for (let e = 1; e < s.length; e++) c += o(s[e - 1], s[e]);
				return c < 1e-6 && t.fail("curve: the points must not all coincide", i), n.forEach((e, t) => a.channels.push(`points.${t}.x`, `points.${t}.y`)), {
					...a,
					defaults: [...a.defaults, ...n.flatMap(() => [0, 0])],
					type: "curve",
					rest: n,
					bind: r,
					restLine: s,
					subdivide: e.subdivide ?? c / (4 * (n.length - 1)) / 2
				};
			}
		}
	});
}
var er = (e, t) => {
	for (let n = 0; n < 6; n++) if (Math.abs(e[n] - t[n]) > 1e-9) return !1;
	return !0;
};
function tr(e, t, n) {
	n[0] = 1;
	let r = 1 - t;
	for (let i = 1; i <= e; i++) {
		let e = 0;
		for (let a = 0; a < i; a++) {
			let i = n[a];
			n[a] = e + r * i, e = t * i;
		}
		n[i] = e;
	}
}
var nr = (e, t, n) => u(t[n], e[n].setupWorldInv);
function rr(e, t) {
	let n = t[0] - e[0], r = t[1] - e[1], i = Math.hypot(n, r), a = n / i, o = r / i;
	return [[
		a,
		o,
		-o,
		a,
		e[0],
		e[1]
	], i];
}
function ir(e, t, n, r) {
	let i = v(r[0] ?? 1, 0, 1), a = nr(t, n, e.bone), o = (e) => [r[1 + 2 * e] ?? 0, r[2 + 2 * e] ?? 0], s = {
		deformer: e,
		identity: !0,
		map: (e) => e
	};
	if (i <= 0) return s;
	let l = (t) => ({
		deformer: e,
		identity: !1,
		map: i >= 1 ? t : (e) => {
			let n = t(e);
			return [e[0] + (n[0] - e[0]) * i, e[1] + (n[1] - e[1]) * i];
		}
	});
	switch (e.type) {
		case "lattice": {
			let r = e.rest.length, i = new Float64Array(2 * r), c = !1;
			for (let s = 0; s < r; s++) {
				let r = o(s);
				(r[0] !== 0 || r[1] !== 0) && (c = !0);
				let l = e.bind[s] >= 0 ? nr(t, n, e.bind[s]) : a;
				l !== a && !er(l, a) && (c = !0);
				let u = p(l, [e.rest[s][0] + r[0], e.rest[s][1] + r[1]]);
				i[2 * s] = u[0], i[2 * s + 1] = u[1];
			}
			if (!c) return s;
			let u = d(a), { cols: f, rows: m, box: h } = e, g = new Float64Array(f), _ = new Float64Array(m);
			return l((t) => {
				let n = p(u, t), r = (n[0] - h[0]) / h[2], o = (n[1] - h[1]) / h[3], s = v(r, 0, 1), c = v(o, 0, 1), l = 0, d = 0;
				if (e.interpolation === "bezier") {
					tr(f - 1, s, g), tr(m - 1, c, _);
					for (let e = 0; e < m; e++) {
						let t = _[e];
						if (t !== 0) for (let n = 0; n < f; n++) {
							let r = t * g[n], a = 2 * (e * f + n);
							l += r * i[a], d += r * i[a + 1];
						}
					}
				} else {
					let e = s * (f - 1), t = c * (m - 1), n = Math.min(f - 2, Math.floor(e)), r = Math.min(m - 2, Math.floor(t)), a = e - n, o = t - r, u = 2 * (r * f + n), p = u + 2, h = u + 2 * f, g = h + 2, _ = (1 - a) * (1 - o), v = a * (1 - o), y = (1 - a) * o, b = a * o;
					l = _ * i[u] + v * i[p] + y * i[h] + b * i[g], d = _ * i[u + 1] + v * i[p + 1] + y * i[h + 1] + b * i[g + 1];
				}
				let y = (r - s) * h[2], b = (o - c) * h[3];
				return (y !== 0 || b !== 0) && (l += a[0] * y + a[2] * b, d += a[1] * y + a[3] * b), [l, d];
			});
		}
		case "bend": {
			let t = (r[1] ?? 0) * c;
			if (Math.abs(t) < 1e-9) return s;
			let [n, i] = rr(e.from, e.to), o = u(a, n), f = d(o), m = i / t;
			return l((e) => {
				let [n, r] = p(f, e);
				if (n <= 0) return e;
				let a = t * Math.min(n, i) / i, s = Math.sin(a), c = Math.cos(a), l = (m - r) * s, u = m - (m - r) * c;
				return n > i && (l += (n - i) * c, u += (n - i) * s), p(o, [l, u]);
			});
		}
		case "bulge": {
			let t = v(r[1] ?? 0, -.95, 1.2);
			if (t === 0) return s;
			let n = d(a), [i, o] = e.center, c = e.radius;
			return l((e) => {
				let r = p(n, e), s = r[0] - i, l = r[1] - o, u = (s * s + l * l) / (c * c);
				if (u >= 1) return e;
				let d = 1 + t * (1 - u) * (1 - u);
				return p(a, [i + s * d, o + l * d]);
			});
		}
		case "squash": {
			let t = Math.max(-.9, r[1] ?? 0), n = r[2] ?? 0;
			if (t === 0 && n === 0) return s;
			let [i, o] = rr(e.from, e.to), c = u(a, i), f = d(c), m = 1 + t;
			return l((e) => {
				let [t, r] = p(f, e), i = (1 + n * v(t, 0, o) / o) / m;
				return p(c, [t < 0 ? t : t <= o ? t * m : o * m + (t - o), r * i]);
			});
		}
		case "curve": {
			let r = e.rest.length, i = d(a), c = !1, u = e.rest.map((r, s) => {
				let l = o(s);
				(l[0] !== 0 || l[1] !== 0) && (c = !0);
				let u = e.bind[s] >= 0 ? nr(t, n, e.bind[s]) : a;
				return u !== a && !er(u, a) && (c = !0), u === a ? [r[0] + l[0], r[1] + l[1]] : p(i, p(u, [r[0] + l[0], r[1] + l[1]]));
			});
			if (!c || r < 2) return s;
			let f = Yn(u, 1, Qn), m = e.restLine, h = m.length - 1;
			return l((e) => {
				let t = p(i, e), n = 0, r = Infinity;
				for (let e = 0; e < h; e++) {
					let i = m[e][0], a = m[e][1], o = m[e + 1][0] - i, s = m[e + 1][1] - a, c = o * o + s * s || 1e-12, l = v(((t[0] - i) * o + (t[1] - a) * s) / c, 0, 1), u = i + o * l - t[0], d = a + s * l - t[1], f = u * u + d * d;
					f < r && (r = f, n = e);
				}
				let o = m[n], s = m[n + 1], c = s[0] - o[0], l = s[1] - o[1], u = Math.hypot(c, l) || 1e-12, d = ((t[0] - o[0]) * c + (t[1] - o[1]) * l) / (u * u), g = (c * (t[1] - o[1]) - l * (t[0] - o[0])) / u, _ = f[n], y = f[n + 1], b = y[0] - _[0], x = y[1] - _[1], S = Math.hypot(b, x) || 1e-12;
				return p(a, [_[0] + b * d - x / S * g, _[1] + x * d + b / S * g]);
			});
		}
	}
}
function ar(e) {
	let t = l();
	if (!e) return t;
	for (let n of e.matchAll(/(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^)]*)\)/g)) {
		let e = n[2].split(/[\s,]+/).filter(Boolean).map(Number);
		if (e.some((e) => !Number.isFinite(e))) continue;
		let r;
		switch (n[1]) {
			case "matrix":
				if (e.length < 6) continue;
				r = [
					e[0],
					e[1],
					e[2],
					e[3],
					e[4],
					e[5]
				];
				break;
			case "translate":
				r = [
					1,
					0,
					0,
					1,
					e[0] ?? 0,
					e[1] ?? 0
				];
				break;
			case "scale":
				r = [
					e[0] ?? 1,
					0,
					0,
					e[1] ?? e[0] ?? 1,
					0,
					0
				];
				break;
			case "rotate": {
				let t = (e[0] ?? 0) * c, n = Math.cos(t), i = Math.sin(t);
				r = [
					n,
					i,
					-i,
					n,
					0,
					0
				], e.length >= 3 && (r = u(u([
					1,
					0,
					0,
					1,
					e[1],
					e[2]
				], r), [
					1,
					0,
					0,
					1,
					-e[1],
					-e[2]
				]));
				break;
			}
			case "skewX":
				r = [
					1,
					0,
					Math.tan((e[0] ?? 0) * c),
					1,
					0,
					0
				];
				break;
			default: r = [
				1,
				Math.tan((e[0] ?? 0) * c),
				0,
				1,
				0,
				0
			];
		}
		t = u(t, r);
	}
	return t;
}
var or = .5522847498307936;
function sr(e, t, n, r) {
	let i = n * or, a = r * or;
	return `M${e + n} ${t}C${e + n} ${t + a} ${e + i} ${t + r} ${e} ${t + r}C${e - i} ${t + r} ${e - n} ${t + a} ${e - n} ${t}C${e - n} ${t - a} ${e - i} ${t - r} ${e} ${t - r}C${e + i} ${t - r} ${e + n} ${t - a} ${e + n} ${t}Z`;
}
function cr(e, t, n, r, i, a) {
	if (i <= 0 || a <= 0) return `M${e} ${t}H${e + n}V${t + r}H${e}Z`;
	i = Math.min(i, n / 2), a = Math.min(a, r / 2);
	let o = i * (1 - or), s = a * (1 - or);
	return `M${e + i} ${t}H${e + n - i}C${e + n - o} ${t} ${e + n} ${t + s} ${e + n} ${t + a}V${t + r - a}C${e + n} ${t + r - s} ${e + n - o} ${t + r} ${e + n - i} ${t + r}H${e + i}C${e + o} ${t + r} ${e} ${t + r - s} ${e} ${t + r - a}V${t + a}C${e} ${t + s} ${e + o} ${t} ${e + i} ${t}Z`;
}
var lr = {
	path: ["d"],
	rect: [
		"x",
		"y",
		"width",
		"height",
		"rx",
		"ry"
	],
	circle: [
		"cx",
		"cy",
		"r"
	],
	ellipse: [
		"cx",
		"cy",
		"rx",
		"ry"
	],
	line: [
		"x1",
		"y1",
		"x2",
		"y2"
	],
	polyline: ["points"],
	polygon: ["points"]
};
function ur(e, t) {
	let n = (e, n) => {
		let r = t(e);
		if (r === void 0) return n;
		if (/%|auto/.test(r)) return;
		let i = Number.parseFloat(r);
		return Number.isFinite(i) ? i : void 0;
	};
	switch (e) {
		case "path": return t("d")?.trim() || void 0;
		case "rect": {
			let e = n("x", 0), r = n("y", 0), i = n("width"), a = n("height");
			if (e === void 0 || r === void 0 || i === void 0 || a === void 0 || i <= 0 || a <= 0) return;
			let o = t("rx") === void 0 ? void 0 : n("rx"), s = t("ry") === void 0 ? void 0 : n("ry");
			return t("rx") !== void 0 && o === void 0 || t("ry") !== void 0 && s === void 0 ? void 0 : cr(e, r, i, a, o ?? s ?? 0, s ?? o ?? 0);
		}
		case "circle": {
			let e = n("cx", 0), t = n("cy", 0), r = n("r");
			return e === void 0 || t === void 0 || r === void 0 || r <= 0 ? void 0 : sr(e, t, r, r);
		}
		case "ellipse": {
			let e = n("cx", 0), t = n("cy", 0), r = n("rx"), i = n("ry");
			if (e === void 0 || t === void 0) return;
			let a = r ?? i, o = i ?? r;
			return a === void 0 || o === void 0 || a <= 0 || o <= 0 ? void 0 : sr(e, t, a, o);
		}
		case "line": {
			let e = [
				"x1",
				"y1",
				"x2",
				"y2"
			].map((e) => n(e, 0));
			return e.some((e) => e === void 0) ? void 0 : `M${e[0]} ${e[1]}L${e[2]} ${e[3]}`;
		}
		case "polyline":
		case "polygon": {
			let n = (t("points") ?? "").trim().split(/[\s,]+/).filter(Boolean).map(Number);
			if (n.length < 4 || n.some((e) => !Number.isFinite(e))) return;
			let r = `M${n[0]} ${n[1]}`;
			for (let e = 2; e + 1 < n.length; e += 2) r += `L${n[e]} ${n[e + 1]}`;
			return e === "polygon" ? `${r}Z` : r;
		}
	}
}
function dr(e, t) {
	return t > 0 ? e.map((e) => {
		let n = [], r = (e, i, a) => {
			let [o, s, c] = i;
			if (Math.hypot(o[0] - e[0], o[1] - e[1]) + Math.hypot(s[0] - o[0], s[1] - o[1]) + Math.hypot(c[0] - s[0], c[1] - s[1]) <= t || a >= 6) {
				n.push(i);
				return;
			}
			let l = (e, t) => [(e[0] + t[0]) / 2, (e[1] + t[1]) / 2], u = l(e, o), d = l(o, s), f = l(s, c), p = l(u, d), m = l(d, f), h = l(p, m);
			r(e, [
				u,
				p,
				h
			], a + 1), r(h, [
				m,
				f,
				c
			], a + 1);
		}, i = e.start;
		for (let t of e.segments) r(i, t, 0), i = t[2];
		return {
			start: e.start,
			segments: n,
			closed: e.closed
		};
	}) : e;
}
var fr = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<(\/?)([A-Za-z][\w:.-]*)((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>/g, pr = /([^\s"'>/=]+)\s*=\s*("[^"]*"|'[^']*')/g, mr = new Set([
	"pattern",
	"marker",
	"symbol",
	"text",
	"filter",
	"linearGradient",
	"radialGradient",
	"foreignObject",
	"style",
	"title",
	"desc",
	"metadata",
	"image"
]);
function hr(e, t) {
	let n = [], r = [], i = [], a = "", o = 0;
	for (let s of e.matchAll(fr)) {
		a += e.slice(o, s.index), o = s.index + s[0].length;
		let [c, l, d, f = "", p] = s;
		if (d === void 0) {
			a += c;
			continue;
		}
		if (l) {
			let e = i.length - 1;
			for (; e >= 0 && i[e].tag !== d;) e--;
			let t = e >= 0 ? i[e] : void 0;
			e >= 0 && (i.length = e), a += t?.rename ? "</path>" : c;
			continue;
		}
		let m = i[i.length - 1], h = /* @__PURE__ */ new Map();
		for (let e of f.matchAll(pr)) h.set(e[1], e[2].slice(1, -1));
		let g = h.has("transform") ? ar(h.get("transform")) : null, _ = g ? m?.T ? u(m.T, g) : g : m?.T ?? null, v = (m?.skip ?? !1) || mr.has(d) || d === "clipPath" && h.get("clipPathUnits") === "objectBoundingBox" || d === "mask" && h.get("maskContentUnits") === "objectBoundingBox", y = lr[d], b, x;
		if (y && !v && (b = ur(d, (e) => h.get(e)), b !== void 0)) try {
			x = dr(Bn(b), t);
		} catch {
			x = void 0;
		}
		if (x && y) {
			let e = f.replace(pr, (e, t) => y.includes(t) ? "" : e).replace(/\s+$/, "");
			n.push(a), a = "", r.push({
				open: `<path${e} d="`,
				close: p ? "\"/>" : "\">",
				path: x,
				T: _
			}), p || i.push({
				tag: d,
				T: _,
				skip: v,
				rename: d !== "path"
			});
			continue;
		}
		a += c, p || i.push({
			tag: d,
			T: _,
			skip: v
		});
	}
	return a += e.slice(o), n.push(a), {
		chunks: n,
		shapes: r
	};
}
function gr(e, t) {
	let n = e.chunks[0];
	for (let r = 0; r < e.shapes.length; r++) {
		let i = e.shapes[r], a = t;
		if (i.T) {
			let e = i.T, n = d(e);
			a = (r) => p(n, t(p(e, r)));
		}
		n += i.open + Un(Hn(i.path, Vn(i.path).map(a))) + i.close + e.chunks[r + 1];
	}
	return n;
}
function _r(e, t, n = 0) {
	let r = dr(Bn(e), n);
	return Un(Hn(r, Vn(r).map(t)));
}
var vr = 512, yr = /* @__PURE__ */ new WeakMap();
function br(e, t, n) {
	let r = yr.get(e);
	r || yr.set(e, r = /* @__PURE__ */ new Map());
	let i = `${n}|${t}`, a = r.get(i);
	return a || (r.size >= vr && r.clear(), a = hr(t, n), r.set(i, a)), a;
}
function xr(e, t, n, r = null) {
	let i = t.filter((e) => !e.identity);
	if (!i.length) return e;
	let a = Math.min(...i.map((e) => e.deformer.subdivide)), o = (e) => {
		let t = e;
		for (let e of i) t = e.map(t);
		return t;
	}, s = (e) => {
		if (!e) return o;
		let t = d(e);
		return (n) => p(t, o(p(e, n)));
	};
	switch (e.kind) {
		case "markup": {
			let t = e.transform ? r ? u(r, e.transform) : e.transform : r;
			return {
				...e,
				markup: gr(br(n, e.markup, a), s(t))
			};
		}
		case "path":
			if (!e.d) return e;
			try {
				return {
					...e,
					d: _r(e.d, s(r), a)
				};
			} catch {
				return e;
			}
		case "group": {
			let t = e.transform ? r ? u(r, e.transform) : e.transform : r;
			return {
				...e,
				children: e.children.map((e) => xr(e, i, n, t))
			};
		}
	}
}
//#endregion
//#region ../../../../../../private/tmp/pencil-animestudio-source/packages/core/src/drivers.ts
function Sr(e, t, n, r) {
	return (e.drivers ?? []).map((e, i) => {
		let a = `drivers[${i}]`, o, s = e.driver.split(".");
		if (s[0] === "controls" && s.length === 3) {
			let t = n[s[1]];
			t || r(`unknown control "${s[1]}"`, `${a}.driver`), (t.type !== "pose" || !(s[2] in t.poses)) && r(`"${e.driver}": ${t.type === "pose" ? `control "${s[1]}" has no pose "${s[2]}"` : `control "${s[1]}" is not a pose control`}`, `${a}.driver`), o = {
				kind: "poseWeight",
				control: s[1],
				pose: s[2]
			};
		} else {
			let n;
			try {
				n = t(e.driver);
			} catch (e) {
				return r(e.message, `${a}.driver`);
			}
			(n.kind === "part" && n.prop === "variant" || n.kind === "behavior" || n.kind === "physics") && r(`"${e.driver}" cannot drive (use a bone, control, morph, deformer, IK or opacity channel)`, `${a}.driver`), o = {
				kind: "channel",
				ref: n
			};
		}
		let c;
		try {
			c = t(e.target);
		} catch (e) {
			return r(e.message, `${a}.target`);
		}
		c.kind === "bone" || c.kind === "morph" || c.kind === "deformer" || c.kind === "ik" && (c.prop === "x" || c.prop === "y") || r(`"${e.target}" cannot be driven (targets: bones.<id>.<prop>, parts.<id>.morph.<shape>, deformers.<id>.<channel>, ik.<id>.x|y)`, `${a}.target`);
		let l = re(e.map);
		return l.some((e) => typeof e.v != "number") && r("map outputs must be numbers", `${a}.map`), {
			driver: e.driver,
			target: e.target,
			source: o,
			ref: c,
			map: l
		};
	});
}
function Cr(e, t) {
	if (t.kind === "poseWeight") {
		let n = e.controls[t.control];
		return typeof n == "string" ? +(n === t.pose) : n && typeof n == "object" && !Array.isArray(n) ? n[t.pose] ?? 0 : 0;
	}
	let n = t.ref;
	switch (n.kind) {
		case "bone": {
			let t = n.index;
			switch (n.prop) {
				case "x": return e.bx[t];
				case "y": return e.by[t];
				case "rotation": return e.brot[t];
				case "scaleX": return e.bsx[t];
				case "scaleY": return e.bsy[t];
				case "squash": return e.bsq[t];
				case "rotationMix": return e.brotMix[t];
				case "turn": return e.bturn[t];
				case "spread": return e.bspread[t];
				case "hang": return e.bhang[t];
			}
			return 0;
		}
		case "morph": return e.morph[n.index][n.shape] ?? 0;
		case "deformer": return e.deform[n.index][n.slot] ?? 0;
		case "part": return e.opacity[n.index];
		case "ik": return n.prop === "x" ? e.ikX[n.index] : n.prop === "y" ? e.ikY[n.index] : n.prop === "mix" ? e.ikMix[n.index] : e.ikBend[n.index];
		case "control": {
			let t = e.controls[n.name];
			return typeof t == "number" ? t : 0;
		}
		default: return 0;
	}
}
function wr(e, t, n) {
	switch (t.kind) {
		case "bone": {
			let r = t.index;
			if (t.prop === "clipMix") return;
			let i = {
				x: e.bx,
				y: e.by,
				rotation: e.brot,
				scaleX: e.bsx,
				scaleY: e.bsy,
				squash: e.bsq,
				rotationMix: e.brotMix,
				turn: e.bturn,
				spread: e.bspread,
				hang: e.bhang
			}[t.prop];
			i[r] += n;
			return;
		}
		case "morph": {
			let r = e.morph[t.index];
			r[t.shape] = (r[t.shape] ?? 0) + n;
			return;
		}
		case "deformer":
			e.deform[t.index][t.slot] += n;
			return;
		case "ik":
			t.prop === "x" ? e.ikX[t.index] += n : t.prop === "y" && (e.ikY[t.index] += n);
			return;
	}
}
function Tr(e, t) {
	if (!e.drivers.length) return !1;
	let n = t.state, r = !1;
	if (t.driven) for (let e = t.driven.length - 1; e >= 0; e--) {
		let i = t.driven[e];
		wr(n, i.ref, -i.delta), i.ref.kind === "bone" && i.delta !== 0 && (r = !0);
	}
	let i = [];
	for (let t of e.drivers) {
		let e = se(t.map, Cr(n, t.source)), a = typeof e == "number" && Number.isFinite(e) ? e : 0;
		wr(n, t.ref, a), i.push({
			ref: t.ref,
			delta: a
		}), t.ref.kind === "bone" && a !== 0 && (r = !0);
	}
	return t.driven = i, r;
}
//#endregion
//#region ../../../../../../private/tmp/pencil-animestudio-source/packages/core/src/rig.ts
var Er = class extends Error {
	path;
	constructor(e, t) {
		super(t ? `${t}: ${e}` : e), this.path = t, this.name = "RigError";
	}
}, Dr = {
	interval: [2, 5],
	duration: .15
};
function Or(e, t) {
	return e.replace(/palette\(\s*([\w-]+)\s*\)/g, (e, n) => t[n] ?? e);
}
function kr(e, t) {
	return t ? e.replace(/\bid\s*=\s*(["'])([^"']+)\1/g, (e, n, r) => `id=${n}${t}-${r}${n}`).replace(/url\(\s*#([^)\s]+)\s*\)/g, (e, n) => `url(#${t}-${n})`).replace(/(href\s*=\s*)(["'])#([^"']+)\2/g, (e, n, r, i) => `${n}${r}#${t}-${i}${r}`) : e;
}
function Ar(e, t = 0, n = 0, r = 0, i = 1, a = 1, o = 0) {
	let s = 1 + Math.max(-.9, o);
	return f(e.x + t, e.y + n, e.rotation + r, e.scaleX * i * s, e.scaleY * a / s);
}
function jr(e, t, n, r) {
	if (!t) return n;
	if (e.inheritRotation && e.inheritScale) return u(t, n);
	let i = p(t, [n[4], n[5]]), a = Math.hypot(t[0], t[1]), o = (t[0] * t[3] - t[1] * t[2]) / (a || 1), s = Math.hypot(n[0], n[1]), c = (n[0] * n[3] - n[1] * n[2]) / (s || 1), l = (e.inheritRotation ? h(t) : 0) + r;
	return f(i[0], i[1], l, e.inheritScale ? a * s : s, e.inheritScale ? o * c : c);
}
var Mr = [
	"x",
	"y",
	"rotation",
	"scaleX",
	"scaleY",
	"squash",
	"rotationMix",
	"turn",
	"spread",
	"hang",
	"clipMix"
], Nr = (e, t) => {
	let n = [...t];
	return n.length ? ` Known ${e}: ${n.join(", ")}.` : ` This character has no ${e}.`;
};
function Pr(e, t) {
	let n = t.split("."), r = (e) => {
		throw new Er(e, `channel "${t}"`);
	};
	switch (n[0]) {
		case "bones": {
			let t = e.boneIndex.get(n[1]);
			t === void 0 && r(`unknown bone "${n[1]}".` + Nr("bones", e.boneIndex.keys()));
			let i = n[2];
			return (!Mr.includes(i) || n.length !== 3) && r(`expected bones.<id>.(${Mr.join("|")}).`), {
				kind: "bone",
				index: t,
				prop: i
			};
		}
		case "parts": {
			let t = e.partIndex.get(n[1]);
			t === void 0 && r(`unknown part "${n[1]}".` + Nr("parts", e.partIndex.keys()));
			let i = e.parts[t];
			return n[2] === "morph" && n.length === 4 ? (i.type !== "morph" && r(`part "${n[1]}" is not a morph part.`), i.type === "morph" && !(n[3] in i.shapes) && r(`unknown shape "${n[3]}".` + Nr("shapes", Object.keys(i.shapes))), {
				kind: "morph",
				index: t,
				shape: n[3]
			}) : (n[2] === "variant" || n[2] === "opacity") && n.length === 3 ? (n[2] === "variant" && i.type !== "switch" && r(`part "${n[1]}" is not a switch part.`), {
				kind: "part",
				index: t,
				prop: n[2]
			}) : r("expected parts.<id>.variant, parts.<id>.opacity or parts.<id>.morph.<shape>.");
		}
		case "ik": {
			let t = e.ik.findIndex((e) => e.id === n[1]);
			t < 0 && r(`unknown IK chain "${n[1]}".` + Nr("IK chains", e.ik.map((e) => e.id)));
			let i = n[2];
			return (![
				"x",
				"y",
				"mix",
				"bend"
			].includes(i) || n.length !== 3) && r("expected ik.<id>.(x|y|mix|bend)."), {
				kind: "ik",
				index: t,
				prop: i
			};
		}
		case "controls": return (n.length !== 2 || !(n[1] in e.controls)) && r(`unknown control "${n[1]}".` + Nr("controls", Object.keys(e.controls))), {
			kind: "control",
			name: n[1]
		};
		case "behaviors": {
			let t = e.behaviors.findIndex((e) => e.id === n[1]);
			return (t < 0 || n[2] !== "mix") && r("expected behaviors.<id>.mix." + Nr("behaviors", e.behaviors.map((e) => e.id))), {
				kind: "behavior",
				index: t
			};
		}
		case "physics": {
			let t = Number(n[1]);
			return (!Number.isInteger(t) || t < 0 || t >= e.physics.length || n[2] !== "mix") && r(`expected physics.<index>.mix with index in 0..${e.physics.length - 1}.`), {
				kind: "physics",
				index: t
			};
		}
		case "deformers": {
			let t = e.deformers ?? [], i = t.findIndex((e) => e.id === n[1]);
			i < 0 && r(`unknown deformer "${n[1]}".` + Nr("deformers", t.map((e) => e.id)));
			let a = t[i].channels.indexOf(n.slice(2).join("."));
			return a < 0 && r(`expected deformers.${n[1]}.(${Fr(t[i].channels)}).`), {
				kind: "deformer",
				index: i,
				slot: a
			};
		}
	}
	return r("channel must start with bones., parts., ik., controls., behaviors., physics. or deformers.");
}
function Fr(e) {
	let t = e.filter((e) => e.startsWith("points."));
	return [...e.filter((e) => !e.startsWith("points.")), ...t.length ? [`points.<0..${t.length / 2 - 1}>.x|y`] : []].join("|");
}
var Ir = {
	A: ["X"],
	B: ["C", "A"],
	C: ["B", "D"],
	D: ["C", "B"],
	E: [
		"C",
		"F",
		"D"
	],
	F: ["E", "A"],
	G: ["B", "A"],
	H: ["C", "B"],
	X: ["A"]
};
function Lr(e, t, n) {
	if (t.type !== "switch" && t.type !== "morph") return;
	let r = t.type === "switch" ? t.variants : t.shapes, i = [n], a = /* @__PURE__ */ new Set();
	for (let t = 0; t < i.length; t++) {
		let n = i[t];
		if (a.has(n)) continue;
		a.add(n);
		let o = e.map[n] ?? n;
		if (o in r) return o;
		i.push(...Ir[n] ?? []);
	}
}
function Rr(e, t) {
	let n = typeof e == "number" ? [e] : e;
	return n.length === 1 ? Array(t).fill(n[0]) : Array.from({ length: t }, (e, r) => {
		let i = t === 1 ? 0 : r / (t - 1) * (n.length - 1), a = Math.min(n.length - 2, Math.floor(i));
		return n[a] + (n[a + 1] - n[a]) * (i - a);
	});
}
function zr(e, t = {}) {
	let n = {
		...e.palette ?? {},
		...t.palette ?? {}
	}, r = (e) => kr(Jt(Or(e, n)), t.idPrefix), i = (e) => e === void 0 ? void 0 : Or(e, n), a = [], o = /* @__PURE__ */ new Map();
	e.skeleton.forEach((e, t) => {
		let n = `skeleton[${t}] (${e.id})`;
		if (o.has(e.id)) throw new Er(`duplicate bone id "${e.id}"`, n);
		let r = -1;
		if (e.parent !== void 0) {
			let t = o.get(e.parent);
			if (t === void 0) throw new Er(`parent "${e.parent}" is not declared before this bone`, n);
			r = t;
		}
		let i = r >= 0 ? a[r].setupWorld : void 0, s = e.from !== void 0 || e.to !== void 0, c = e.x !== void 0 || e.y !== void 0 || e.rotation !== void 0;
		if (s && c) throw new Er("use either setup form (from/to) or local form (x/y/rotation), not both", n);
		let l = {
			id: e.id,
			index: t,
			parent: r,
			x: e.x ?? 0,
			y: e.y ?? 0,
			rotation: e.rotation ?? 0,
			length: e.length ?? 0,
			scaleX: e.scaleX ?? 1,
			scaleY: e.scaleY ?? 1,
			mass: e.mass ?? 1,
			limits: e.limits?.rotation,
			inheritRotation: e.inheritRotation ?? !0,
			inheritScale: e.inheritScale ?? !0,
			setupWorld: [
				1,
				0,
				0,
				1,
				0,
				0
			],
			setupWorldInv: [
				1,
				0,
				0,
				1,
				0,
				0
			]
		};
		if (s) {
			let t = e.from ?? (i ? p(i, [0, 0]) : [0, 0]), n = i ? p(d(i), t) : t;
			l.x = n[0], l.y = n[1];
			let r = e.to && w(e.to, t) > 1e-9 ? x(e.to, t) : [1, 0], a, o = 1;
			if (i && l.inheritRotation && l.inheritScale) a = m(d(i), r);
			else {
				let e = i && l.inheritRotation ? h(i) : 0, t = (b(r) - e) * (Math.PI / 180), n = Math.hypot(r[0], r[1]);
				a = [Math.cos(t) * n, Math.sin(t) * n], i && l.inheritScale && (o = g(i));
			}
			l.rotation = y(b(a) + (l.scaleX < 0 ? 180 : 0)), e.to && e.length === void 0 && (l.length = Math.hypot(a[0], a[1]) / (o * Math.abs(l.scaleX || 1)));
		}
		l.setupWorld = jr(l, i, Ar(l), l.rotation), l.setupWorldInv = d(l.setupWorld), a.push(l), o.set(e.id, t);
	});
	let s = (e, t) => {
		let n = o.get(e);
		if (n === void 0) throw new Er(`unknown bone "${e}".` + Nr("bones", o.keys()), t);
		return n;
	}, c = (e) => p(a[e].setupWorld, [a[e].length, 0]), l = (e) => p(a[e].setupWorld, [0, 0]), u = (t, n) => {
		if (t === "" || t.trimStart().startsWith("<")) return r(t);
		let i = e.art?.[t];
		if (i === void 0) throw new Er(`unknown art "${t}".` + Nr("art entries", Object.keys(e.art ?? {})), n);
		return r(i);
	}, f = /* @__PURE__ */ new Map();
	e.parts.forEach((e, t) => {
		if (f.has(e.id)) throw new Er(`duplicate part id "${e.id}"`, `parts[${t}]`);
		f.set(e.id, t);
	});
	let _ = (e) => ({
		fill: i(e.fill),
		stroke: i(e.stroke),
		strokeWidth: e.strokeWidth,
		attrs: e.attrs ? Object.fromEntries(Object.entries(e.attrs).map(([e, t]) => [e, typeof t == "string" ? r(t) : t])) : void 0
	}), v = e.parts.map((e, t) => {
		let n = `parts[${t}] (${e.id})`, r;
		if (e.visibleWhen) {
			let t = f.get(e.visibleWhen.part);
			if (t === void 0) throw new Er(`visibleWhen references unknown part "${e.visibleWhen.part}"`, n);
			let i = e.visibleWhen.variant;
			r = {
				part: t,
				variants: Array.isArray(i) ? i : [i]
			};
			let a = e.visibleWhen.and;
			if (a) {
				let e = f.get(a.part);
				if (e === void 0) throw new Er(`visibleWhen references unknown part "${a.part}"`, n);
				r.and = {
					part: e,
					variants: Array.isArray(a.variant) ? a.variant : [a.variant]
				};
			}
		}
		let a = {
			id: e.id,
			index: t,
			z: e.z ?? 0,
			opacity: e.opacity ?? 1,
			visible: e.visible ?? !0,
			visibleWhen: r
		};
		switch (e.type) {
			case "rigid": return {
				...a,
				type: "rigid",
				bone: s(e.bone, n),
				markup: u(e.art, n),
				space: e.space ?? "setup"
			};
			case "switch": {
				let t = Object.fromEntries(Object.entries(e.variants).map(([e, t]) => [e, u(t, `${n}.variants.${e}`)]));
				if (!(e.default in t)) throw new Er(`default variant "${e.default}" is not in variants`, n);
				let r = e.alt?.map((e, r) => {
					let i = f.get(e.when.part);
					if (i === void 0) throw new Er(`alt[${r}].when references unknown part "${e.when.part}"`, n);
					for (let i of Object.keys(e.variants)) if (!(i in t)) throw new Er(`alt[${r}] draws variant "${i}", which is not in variants`, n);
					return {
						part: i,
						when: Array.isArray(e.when.variant) ? e.when.variant : [e.when.variant],
						variants: Object.fromEntries(Object.entries(e.variants).map(([e, t]) => [e, u(t, `${n}.alt[${r}].variants.${e}`)]))
					};
				});
				return {
					...a,
					type: "switch",
					bone: s(e.bone, n),
					variants: t,
					default: e.default,
					space: e.space ?? "setup",
					...r?.length ? { alt: r } : {}
				};
			}
			case "skinned": {
				let t = e.bones.map((e) => s(e, n)), r = Bn(e.path), i = Vn(r), o;
				if (e.weights) {
					if (e.weights.length !== i.length) throw new Er(`weights has ${e.weights.length} rows but the normalized path has ${i.length} points`, n);
					o = e.weights.map((e) => {
						let n = e.reduce((e, t) => e + t, 0) || 1;
						return t.map((t, r) => (e[r] ?? 0) / n);
					});
				} else {
					let n = e.falloff ?? 2;
					o = i.map((e) => {
						let r = t.map((t) => 1 / (E(e, l(t), c(t)) + 1) ** +n), i = [...r].sort((e, t) => t - e), a = i[Math.min(1, i.length - 1)], o = r.map((e) => e >= a ? e : 0), s = o.reduce((e, t) => e + t, 0) || 1;
						return o.map((e) => e / s);
					});
				}
				return {
					...a,
					type: "skinned",
					path: r,
					influences: t,
					weights: o,
					style: _(e)
				};
			}
			case "hull": return {
				...a,
				type: "hull",
				points: e.points.map((e) => ({
					bone: s(e.bone, n),
					at: e.at,
					r: e.r
				})),
				style: _(e)
			};
			case "solid": {
				let t = (e) => ({
					bone: s(e.bone, n),
					t: e.t ?? 0,
					at: e.at ?? [
						0,
						0,
						0
					]
				}), r = e.bodies.map((e) => ({
					fill: i(e.fill),
					shade: i(e.shade),
					stroke: i(e.stroke),
					strokeWidth: e.strokeWidth ?? 0,
					blend: e.blend ?? 0,
					...e.seamless ? { seamless: !0 } : {},
					...e.over ? { over: e.over } : {},
					...e.margin ? { margin: e.margin } : {},
					...e.join?.length ? { join: e.join } : {},
					...e.open?.length ? { open: e.open.map((e) => ({
						at: t(e),
						r: e.r,
						...e.on ? { on: {
							bone: s(e.on.bone, n),
							at: e.on.at
						} } : {}
					})) } : {},
					shapes: e.shapes.map((e) => {
						let n = e.under ? { under: !0 } : {};
						if (e.box) return {
							kind: "box",
							at: t(e.from),
							size: e.box,
							round: Math.min(e.round ?? 0, ...e.box),
							...n
						};
						if (e.ellipsoid) return {
							kind: "ellipsoid",
							at: t(e.from),
							radii: e.ellipsoid,
							...n
						};
						let r = e.r ?? 0;
						return {
							kind: "cone",
							from: t(e.from),
							to: t(e.to ?? e.from),
							r: typeof r == "number" ? [r, r] : r,
							...n
						};
					})
				}));
				return {
					...a,
					type: "solid",
					step: e.step ?? 2,
					bodies: r
				};
			}
			case "hose": {
				let t = e.bones.map((e) => s(e, n));
				return {
					...a,
					type: "hose",
					bones: t,
					widths: Rr(e.width, t.length + 1),
					cap: e.cap ?? "round",
					smooth: e.smooth ?? 1,
					style: _(e)
				};
			}
			case "morph": {
				let t = Object.keys(e.shapes), r;
				try {
					r = qn([Bn(e.base), ...t.map((t) => Bn(e.shapes[t]))]);
				} catch (e) {
					throw new Er(e.message, n);
				}
				return {
					...a,
					type: "morph",
					bone: s(e.bone, n),
					base: r[0],
					shapes: Object.fromEntries(t.map((e, t) => [e, r[t + 1]])),
					space: e.space ?? "setup",
					style: _(e)
				};
			}
		}
	}), S = v.map((e, t) => ({
		p: e,
		i: t
	})).sort((e, t) => e.p.z - t.p.z || e.i - t.i).map((e) => e.p), C = Object.fromEntries(Object.entries(e.anchors ?? {}).map(([e, t]) => [e, {
		bone: s(t.bone, `anchors.${e}`),
		at: t.at,
		...t.turn ? { turn: t.turn } : {}
	}])), T = (e.ik ?? []).map((e, t) => {
		let n = `ik[${t}] (${e.id})`, r = e.bones.map((e) => s(e, n));
		for (let t = 1; t < r.length; t++) if (a[r[t]].parent !== r[t - 1]) throw new Er(`bone "${e.bones[t]}" must be a child of "${e.bones[t - 1]}"`, n);
		if (e.zigzag && r.length !== 3) throw new Er("a zigzag chain has three bones", n);
		return {
			id: e.id,
			bones: r,
			bend: e.bend ?? 1,
			mix: e.mix ?? 1,
			...e.zigzag ? { zigzag: !0 } : {},
			restTarget: c(r[r.length - 1])
		};
	}), D = (e.physics ?? []).map((e, t) => {
		let n = `physics[${t}]`;
		if (e.type === "spring") {
			let t = e.bones.map((e) => s(e, n));
			for (let r = 1; r < t.length; r++) if (a[t[r]].parent !== t[r - 1]) throw new Er(`bone "${e.bones[r]}" must be a child of "${e.bones[r - 1]}"`, n);
			return {
				type: "spring",
				bones: t,
				stiffness: e.stiffness ?? .5,
				damping: e.damping ?? .3,
				gravity: e.gravity ?? [0, 0],
				inertia: e.inertia ?? 1,
				mix: e.mix ?? 1
			};
		}
		return {
			type: "jiggle",
			bone: s(e.bone, n),
			stiffness: e.stiffness ?? .5,
			damping: e.damping ?? .3,
			translate: e.translate ?? .5,
			squash: e.squash ?? .3,
			mix: e.mix ?? 1
		};
	}), O = (e, t) => {
		let n = f.get(e);
		if (n === void 0) throw new Er(`unknown part "${e}".` + Nr("parts", f.keys()), t);
		return n;
	}, k = (e.behaviors ?? []).map((e, t) => {
		let n = `behaviors[${t}] (${e.id})`;
		switch (e.type) {
			case "blink": {
				let t = v[O(e.part, n)];
				if (t.type !== "switch") throw new Er(`part "${e.part}" must be a switch part`, n);
				for (let r of [e.open, e.closed]) if (!(r in t.variants)) throw new Er(`variant "${r}" not found in part "${e.part}"`, n);
				return {
					type: "blink",
					id: e.id,
					part: t.index,
					open: e.open,
					closed: e.closed,
					interval: e.interval ?? Dr.interval,
					duration: e.duration ?? Dr.duration
				};
			}
			case "breathe": return {
				type: "breathe",
				id: e.id,
				bone: s(e.bone, n),
				amount: e.amount ?? .02,
				period: e.period ?? 3.5
			};
			case "sway": return {
				type: "sway",
				id: e.id,
				bone: s(e.bone, n),
				angle: e.angle ?? 2,
				period: e.period ?? 4
			};
		}
	}), A = (e, t) => {
		throw new Er(e, t);
	}, j = $n(e, {
		boneRef: s,
		partRef: O,
		fail: A
	}), M = v.map(() => []);
	for (let e of j) for (let t of e.parts) M[t].includes(e.index) || M[t].push(e.index);
	let N = {
		boneIndex: o,
		partIndex: f,
		parts: v,
		ik: T,
		behaviors: k,
		physics: D,
		deformers: j,
		controls: {}
	}, P = Object.entries(e.controls ?? {});
	for (let [e] of P) N.controls[e] = {
		type: "pose",
		name: e,
		poses: {}
	};
	for (let [e, t] of P) {
		let n = `controls.${e}`;
		if (t.type === "viseme") {
			let r = (Array.isArray(t.part) ? t.part : [t.part]).map((e) => {
				let t = v[O(e, n)];
				if (t.type !== "switch" && t.type !== "morph") throw new Er(`part "${e}" must be a switch or morph part`, n);
				return t.index;
			});
			N.controls[e] = {
				type: "viseme",
				name: e,
				parts: r,
				map: t.map ?? {}
			};
		} else t.type === "aim" && (N.controls[e] = {
			type: "aim",
			name: e,
			targets: t.targets.map((e) => ({
				bone: s(e.bone, n),
				weight: e.weight ?? 1,
				mode: e.mode ?? "rotate",
				forward: e.forward ?? 0,
				maxAngle: e.maxAngle ?? 60,
				radius: e.radius ?? 0
			}))
		});
	}
	for (let [e, t] of P) {
		if (t.type !== "pose") continue;
		let n = {};
		for (let [r, i] of Object.entries(t.poses)) n[r] = Object.entries(i).map(([t, n]) => {
			let i = Pr(N, t);
			if (i.kind === "control") throw new Er("poses cannot drive other controls", `controls.${e}.poses.${r}`);
			return {
				ref: i,
				value: n
			};
		});
		N.controls[e] = {
			type: "pose",
			name: e,
			poses: n,
			...t.override ? { override: !0 } : {}
		};
	}
	let F = {};
	for (let [t, n] of Object.entries(e.clips ?? {})) F[t] = {
		name: t,
		duration: n.duration,
		loop: n.loop ?? !1,
		stride: n.stride ?? 0,
		...n.clear ? { clear: !0 } : {},
		tracks: Object.entries(n.tracks).map(([e, r]) => {
			let i;
			try {
				i = Pr(N, e);
			} catch (e) {
				throw new Er(e.message, `clips.${t}`);
			}
			let a = n.stepped ? r.map((e) => {
				let t = ee(e);
				return {
					t: t.t,
					v: t.v,
					ease: "hold"
				};
			}) : r;
			return {
				channel: e,
				ref: i,
				track: re(a, n.loop ? { loop: { duration: n.duration } } : {})
			};
		})
	};
	let te = (e.colliders ?? []).map((e, t) => ({
		bone: s(e.bone, `colliders[${t}]`),
		radius: e.radius
	})), ne = Sr(e, (e) => Pr(N, e), N.controls, A), I = e.rig3d ? Ze({
		bones: a,
		boneIndex: o,
		partIndex: f,
		ik: T
	}, e.rig3d) : void 0;
	for (let t of e.parts) {
		if (t.type !== "morph" || !t.clip) continue;
		let e = f.get(t.clip), n = v[f.get(t.id)];
		if (e === void 0 || v[e].type !== "morph") throw new Er(`clip "${t.clip}" is not a morph part`, `parts.${t.id}`);
		n.type === "morph" && (n.clip = e);
	}
	for (let e of v) if (e.type === "solid") {
		if (!I) throw new Er(`solid part "${e.id}" needs a rig3d (its shapes are posed in 3D)`, `parts.${e.id}`);
		for (let t of e.bodies) for (let n of t.shapes) for (let t of n.kind === "cone" ? [n.from, n.to] : [n.at]) if (!I.byIndex.has(t.bone)) throw new Er(`solid part "${e.id}": bone "${a[t.bone].id}" is not a rig3d bone`, `parts.${e.id}`);
	}
	return {
		name: e.name,
		doc: e,
		colliders: te,
		bones: a,
		boneIndex: o,
		parts: v,
		partIndex: f,
		drawOrder: S,
		...I ? { rig3d: I } : {},
		anchors: C,
		ik: T,
		physics: D,
		controls: N.controls,
		behaviors: k,
		clips: F,
		deformers: j,
		partDeformers: M,
		drivers: ne,
		defs: e.defs ? r(e.defs) : "",
		palette: n
	};
}
//#endregion
//#region ../../../../../../private/tmp/pencil-animestudio-source/packages/core/src/lighting.ts
var Br = [
	"x",
	"y",
	"angle",
	"color",
	"intensity",
	"radius",
	"glow"
], Vr = {
	ambient: ["color", "opacity"],
	shading: [
		"color",
		"opacity",
		"rim",
		"rimOpacity",
		"offset",
		"inset"
	],
	grade: ["color", "opacity"],
	vignette: ["color", "opacity"]
};
function Hr(e) {
	return {
		id: e.id,
		type: e.type,
		x: e.x ?? 0,
		y: e.y ?? 0,
		angle: e.angle ?? 90,
		color: e.color ?? "#FFE6B0",
		intensity: e.intensity ?? 1,
		radius: e.radius ?? 600,
		glow: e.glow ?? (e.type === "point" ? .6 : 0),
		parallax: e.parallax ?? 1,
		...e.flicker ? { flicker: {
			amount: e.flicker.amount,
			speed: e.flicker.speed ?? 6
		} } : {}
	};
}
function Ur(e) {
	return {
		ambient: {
			color: e.ambient?.color ?? "#241A4D",
			opacity: e.ambient?.opacity ?? 0
		},
		lights: (e.lights ?? []).map(Hr),
		shading: {
			light: e.shading?.light,
			color: e.shading?.color ?? "#2A2152",
			opacity: e.shading?.opacity ?? (e.shading ? .28 : 0),
			...e.shading?.rim === void 0 ? {} : { rim: e.shading.rim },
			rimOpacity: e.shading?.rimOpacity ?? (e.shading ? .45 : 0),
			offset: e.shading?.offset ?? 9,
			inset: e.shading?.inset ?? 3.5,
			...e.shading?.crowd ? { crowd: e.shading.crowd } : {},
			minHeight: e.shading?.minHeight ?? 90
		},
		grade: {
			color: e.grade?.color ?? "#FFFFFF",
			opacity: e.grade?.opacity ?? 0,
			blend: e.grade?.blend ?? "soft-light"
		},
		vignette: {
			color: e.vignette?.color ?? "#000000",
			opacity: e.vignette?.opacity ?? 0
		}
	};
}
function Wr(e, t) {
	let n = Ur(e), r = t.split(".");
	if (r[0] === "lights" && r.length === 3) {
		let e = n.lights.find((e) => e.id === r[1]);
		if (!e) throw Error(`unknown light "${r[1]}". Known lights: ${n.lights.map((e) => e.id).join(", ") || "none"}.`);
		if (!Br.includes(r[2])) throw Error(`expected lights.<id>.(${Br.join("|")})`);
		return e[r[2]];
	}
	if (r[0] === "lighting" && r.length === 3 && Vr[r[1]]?.includes(r[2])) {
		let e = n[r[1]][r[2]];
		return e === void 0 && r[1] === "shading" && r[2] === "rim" ? (n.lights.find((e) => e.id === n.shading.light) ?? n.lights[0])?.color ?? "#FFFFFF" : e;
	}
	throw Error(`unknown lighting channel "${t}". Use lights.<id>.(${Br.join("|")}) or ` + Object.entries(Vr).map(([e, t]) => `lighting.${e}.(${t.join("|")})`).join(", "));
}
function Gr(e, t, n) {
	let r = Ur(e);
	for (let [e, i] of Object.entries(t)) {
		let t = se(i, n);
		if (t === void 0) continue;
		let a = e.split(".");
		if (a[0] === "lights") {
			let e = r.lights.find((e) => e.id === a[1]);
			e && (e[a[2]] = t);
		} else r[a[1]][a[2]] = t;
	}
	for (let e of r.lights) {
		if (!e.flicker) continue;
		let t = [...e.id].reduce((e, t) => e * 31 + t.charCodeAt(0) | 0, 7), r = .5 + .5 * (k(t, n * e.flicker.speed) * .7 + k(t + 13, n * e.flicker.speed * 2.7) * .3);
		e.intensity *= 1 - e.flicker.amount * Math.max(0, Math.min(1, r));
	}
	return r;
}
var Kr = "<filter id=\"toon-white\" color-interpolation-filters=\"sRGB\"><feColorMatrix type=\"matrix\" values=\"0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 1 0\"/></filter><filter id=\"toon-black\" color-interpolation-filters=\"sRGB\"><feColorMatrix type=\"matrix\" values=\"0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0\"/></filter>", qr = (e) => e.replace(/"/g, "&quot;");
function Jr(e, t) {
	return t.find((t) => t.id === e.shading.light) ?? t[0];
}
function Yr(e) {
	let t = e?.shading?.light;
	if (t === void 0) return;
	let n = (e?.lights ?? []).map((e) => e.id);
	if (!n.includes(t)) return `unknown key light "${t}". Known lights: ${n.join(", ") || "none"}.`;
}
function Xr(e, t, n, r, i, a, o, s, c) {
	let l = e.shading;
	if (!t || l.opacity <= 0 && l.rimOpacity <= 0 || t.intensity <= 0) return "";
	let u, d = t.intensity;
	if (t.type === "directional") {
		let e = t.angle * Math.PI / 180;
		u = [-Math.cos(e), -Math.sin(e)];
	} else {
		let e = t.sx - i[0], n = t.sy - i[1], r = Math.hypot(e, n) || 1;
		u = [e / r, n / r], d *= Math.max(0, Math.min(1, 1.3 - r / Math.max(1, t.sr)));
	}
	if (d <= 0) return "";
	let f = (l.inset + l.offset) * a, [p, m, h, g] = c ? [
		Math.max(0, c[0] - f),
		Math.max(0, c[1] - f),
		Math.min(o, c[2] + f),
		Math.min(s, c[3] + f)
	] : [
		0,
		0,
		o,
		s
	];
	if (h <= p || g <= m) return "";
	let _ = `x="${j(p)}" y="${j(m)}" width="${j(h - p)}" height="${j(g - m)}"`, v = `maskUnits="userSpaceOnUse" ${_}`, y = `sil-${n}`, b = `<defs><g id="${y}">${kr(r, `shade-${n}`)}</g></defs>`, x = (e, t = 0, n = 0) => `<use href="#${y}" filter="url(#${e})"${t || n ? ` transform="translate(${j(t)} ${j(n)})"` : ""}/>`, S = `toon-in-${n}`, C = b + `<filter id="${S}" color-interpolation-filters="sRGB"><feMorphology in="SourceAlpha" operator="erode" radius="${j(l.inset * a)}" result="e"/><feFlood flood-color="#fff"/><feComposite in2="e" operator="in"/></filter>`;
	if (l.opacity > 0 && (C += `<mask id="shade-${n}" ${v}>${x(S)}${x("toon-black", u[0] * f, u[1] * f)}</mask><rect ${_} fill="${qr(l.color)}" opacity="${j(l.opacity * Math.min(1, d))}" mask="url(#shade-${n})" style="mix-blend-mode:multiply"/>`), l.rimOpacity > 0) {
		let e = (l.inset + l.offset * .5) * a;
		C += `<mask id="rim-${n}" ${v}>${x(S)}${x("toon-black", -u[0] * e, -u[1] * e)}</mask><rect ${_} fill="${qr(l.rim ?? t.color)}" opacity="${j(l.rimOpacity * Math.min(1, d))}" mask="url(#rim-${n})" style="mix-blend-mode:screen"/>`;
	}
	return C;
}
function Zr(e, t, n, r) {
	let i = "", a = t.filter((e) => e.type === "point" && e.intensity > 0), o = (e, t, n, r) => `<radialGradient id="${e}"><stop offset="0" stop-color="${qr(t)}" stop-opacity="${j(n)}"/><stop offset="0.45" stop-color="${qr(t)}" stop-opacity="${j(n * .45)}"/><stop offset="1" stop-color="${qr(t)}" stop-opacity="${j(r)}"/></radialGradient>`;
	if (e.ambient.opacity > 0) {
		let t = a.map((e) => `${o(`hole-${e.id}`, "#000", Math.min(1, e.intensity), 0)}<circle cx="${j(e.sx)}" cy="${j(e.sy)}" r="${j(e.sr)}" fill="url(#hole-${e.id})"/>`).join("");
		i += `<mask id="ambient-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="${n}" height="${r}"><rect width="${n}" height="${r}" fill="#fff"/>${t}</mask><rect width="${n}" height="${r}" fill="${qr(e.ambient.color)}" opacity="${j(e.ambient.opacity)}" mask="url(#ambient-mask)" style="mix-blend-mode:multiply"/>`;
	}
	for (let e of a) e.glow <= 0 || (i += `${o(`glow-${e.id}`, e.color, Math.min(1, e.glow * e.intensity), 0)}<circle cx="${j(e.sx)}" cy="${j(e.sy)}" r="${j(e.sr)}" fill="url(#glow-${e.id})" style="mix-blend-mode:screen"/>`);
	return e.grade.opacity > 0 && (i += `<rect width="${n}" height="${r}" fill="${qr(e.grade.color)}" opacity="${j(e.grade.opacity)}" style="mix-blend-mode:${e.grade.blend}"/>`), e.vignette.opacity > 0 && (i += `<radialGradient id="vignette" cx="0.5" cy="0.5" r="0.75"><stop offset="0.55" stop-color="${qr(e.vignette.color)}" stop-opacity="0"/><stop offset="1" stop-color="${qr(e.vignette.color)}" stop-opacity="${j(e.vignette.opacity)}"/></radialGradient><rect width="${n}" height="${r}" fill="url(#vignette)" style="mix-blend-mode:multiply"/>`), i;
}
function Qr(e, t) {
	return e.lights.map((e) => {
		let n = t(e.parallax), r = p(n, [e.x, e.y]), i = Math.hypot(n[0], n[1]);
		return {
			...e,
			sx: r[0],
			sy: r[1],
			sr: e.radius * i
		};
	});
}
//#endregion
//#region ../../../../../../private/tmp/pencil-animestudio-source/packages/core/src/surface.ts
function $r(e, t, n, r, i) {
	let a = 1 - i;
	return [a * a * a * e[0] + 3 * a * a * i * t[0] + 3 * a * i * i * n[0] + i * i * i * r[0], a * a * a * e[1] + 3 * a * a * i * t[1] + 3 * a * i * i * n[1] + i * i * i * r[1]];
}
function ei(e) {
	let t = [];
	for (let n of Bn(e.path)) {
		let e = n.start;
		t.push(e);
		for (let [r, i, a] of n.segments) {
			for (let n = 1; n <= 16; n++) t.push($r(e, r, i, a, n / 16));
			e = a;
		}
	}
	return t.sort((e, t) => e[0] - t[0]), {
		id: e.id,
		points: t
	};
}
function ti(e, t) {
	let n = e.points;
	if (!n.length) return 0;
	if (t <= n[0][0]) return n[0][1];
	if (t >= n[n.length - 1][0]) return n[n.length - 1][1];
	let r = 0, i = n.length - 1;
	for (; i - r > 1;) {
		let e = r + i >> 1;
		n[e][0] <= t ? r = e : i = e;
	}
	let a = n[i][0] - n[r][0];
	return a <= 0 ? n[r][1] : _(n[r][1], n[i][1], (t - n[r][0]) / a);
}
//#endregion
//#region ../../../../../../private/tmp/pencil-animestudio-source/packages/core/src/lipsync.ts
var ni = {
	th: "B",
	sh: "B",
	ch: "B",
	ph: "G",
	oo: "F",
	ee: "B",
	qu: "F",
	lh: "H",
	nh: "B",
	rr: "B",
	ou: "E",
	ow: "E",
	wh: "F"
}, ri = {
	a: "D",
	e: "C",
	i: "B",
	y: "B",
	o: "E",
	u: "F"
};
function ii(e) {
	return e.normalize("NFD").replace(/[̀-ͯ]/g, "");
}
function ai(e) {
	let t = ii(e.toLowerCase()), n = [], r = 0;
	for (; r < t.length;) {
		let e = t[r], i = t.slice(r, r + 2);
		if (ni[i]) {
			let e = ni[i];
			n.push({
				viseme: e,
				weight: e === "F" || e === "E" ? 1 : .7,
				length: 2,
				pause: !1
			}), r += 2;
			continue;
		}
		e in ri ? n.push({
			viseme: ri[e],
			weight: 1,
			length: 1,
			pause: !1
		}) : "mbp".includes(e) ? n.push({
			viseme: "A",
			weight: .6,
			length: 1,
			pause: !1
		}) : "fv".includes(e) ? n.push({
			viseme: "G",
			weight: .6,
			length: 1,
			pause: !1
		}) : e === "l" ? n.push({
			viseme: "H",
			weight: .55,
			length: 1,
			pause: !1
		}) : e === "w" ? n.push({
			viseme: "F",
			weight: .7,
			length: 1,
			pause: !1
		}) : /[a-z]/.test(e) ? n.push({
			viseme: "B",
			weight: .5,
			length: 1,
			pause: !1
		}) : /[0-9]/.test(e) ? n.push({
			viseme: "C",
			weight: 1.2,
			length: 1,
			pause: !1
		}) : ".!?;:".includes(e) ? n.push({
			viseme: "X",
			weight: 3.5,
			length: 1,
			pause: !0
		}) : ",".includes(e) ? n.push({
			viseme: "X",
			weight: 2,
			length: 1,
			pause: !0
		}) : n.push({
			viseme: null,
			weight: .15,
			length: 1,
			pause: !1
		}), r += 1;
	}
	return n;
}
function oi(e, t = 1 / 30) {
	let n = [];
	for (let t of e) {
		let e = n[n.length - 1];
		e && e.value === t.value ? e.end = t.end : n.push({ ...t });
	}
	let r = [];
	for (let e of n) {
		let n = r[r.length - 1];
		n && e.end - e.start < t || n && n.value === e.value ? n.end = e.end : r.push(e);
	}
	return r;
}
function si(e, t = {}) {
	let n = t.start ?? 0, r = ai(e.trim()), i = t.duration ?? Math.max(.3, e.trim().length / 13), a = r.reduce((e, t) => e + t.weight, 0) || 1, o = [], s = n, c = "X";
	for (let e of r) {
		let t = e.weight / a * i, n = e.viseme ?? c;
		o.push({
			start: s,
			end: s + t,
			value: n
		}), e.viseme && (c = e.viseme), s += t;
	}
	return o.push({
		start: s,
		end: s + .1,
		value: "X"
	}), oi(o);
}
//#endregion
//#region ../../../../../../private/tmp/pencil-animestudio-source/packages/core/src/scene/errors.ts
var V = class extends Error {
	path;
	detail;
	problems;
	constructor(e, t, n) {
		super(t ? `${t}: ${e}` : e), this.path = t, this.name = "SceneError", this.detail = e, this.problems = n ?? [{
			path: t ?? "(root)",
			message: e
		}];
	}
}, ci = (e, t) => (e ?? "").replace(/["'<>&\\]/g, "").trim() || t, li = (e) => e.replace(/[^\w-]/g, "_");
function ui(e) {
	let t = ie(e);
	return t ? [
		t[0] / 255,
		t[1] / 255,
		t[2] / 255
	] : [
		0,
		0,
		0
	];
}
var di = {
	duration: .5,
	count: 4,
	color: "#5ec8ff",
	tint: .6,
	opacity: .5
};
function fi(e, t, n) {
	let r = v(n, 0, 1);
	return `<filter id="${li(e)}" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB"><feFlood flood-color="${ci(t, di.color)}" result="c"/><feComposite in="c" in2="SourceAlpha" operator="in" result="s"/><feComposite in="SourceGraphic" in2="s" operator="arithmetic" k1="0" k2="${j(1 - r)}" k3="${j(r)}" k4="0"/></filter>`;
}
function pi(e, t, n, r, i) {
	let a = [];
	for (let o = n; o >= 1; o--) {
		let n = i - o * r;
		n >= e - 1e-9 && n <= t + 1e-9 && n >= 0 && a.push([o, n]);
	}
	return a;
}
var mi = (e, t, n) => e * (1 - (t - 1) / n), hi = [
	"flash",
	"silhouette",
	"invert",
	"posterize"
];
function gi(e, t, n, r) {
	let i = `<filter id="${li(e)}" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">`;
	switch (t) {
		case "silhouette": return i + `<feComponentTransfer in="SourceAlpha" result="a"><feFuncA type="table" tableValues="0 0 1 1"/></feComponentTransfer><feFlood flood-color="${ci(n, "#000000")}"/><feComposite in2="a" operator="in"/></filter>`;
		case "invert": return i + "<feComponentTransfer><feFuncR type=\"table\" tableValues=\"1 0\"/><feFuncG type=\"table\" tableValues=\"1 0\"/><feFuncB type=\"table\" tableValues=\"1 0\"/></feComponentTransfer></filter>";
		case "posterize": {
			let e = ui(n), t = ui(r), a = (n, r) => `<feFunc${n} type="discrete" tableValues="${j(e[r])} ${j(t[r])}"/>`;
			return i + `<feColorMatrix type="matrix" values="0.299 0.587 0.114 0 0 0.299 0.587 0.114 0 0 0.299 0.587 0.114 0 0 0 0 0 1 0"/><feComponentTransfer>${a("R", 0)}${a("G", 1)}${a("B", 2)}</feComponentTransfer></filter>`;
		}
	}
}
function _i(e) {
	let t = ie(e);
	return t ? `#${t.map((e) => (255 - e).toString(16).padStart(2, "0")).join("")}` : e;
}
function vi(e, t, n) {
	let r = ie(e);
	return r && (.299 * r[0] + .587 * r[1] + .114 * r[2]) / 255 < .5 ? t : n;
}
var yi = {
	angle: 90,
	duration: .4,
	anchor: "origin"
};
function bi(e) {
	if (e <= 0 || e >= 1) return 0;
	if (e < .2) return s("easeOut")(e / .2);
	if (e < .6) return 1;
	let t = (e - .6) / .4;
	return (1 - t) * (1 - t) * Math.cos(t * 1.5 * Math.PI);
}
function xi(e, t, n) {
	let r = Math.max(.1, n), i = 1 / r, a = t * Math.PI / 180, o = Math.cos(a), s = Math.sin(a), c = r * o * o + i * s * s, l = (r - i) * o * s, u = r * s * s + i * o * o;
	return [
		c,
		l,
		l,
		u,
		e[0] - (c * e[0] + l * e[1]),
		e[1] - (l * e[0] + u * e[1])
	];
}
var Si = (e) => e * e * e - e * e * e * e / 2, Ci = (e) => e * e * (3 - 2 * e);
function wi(e, t, n) {
	let r = [0, 0], i = [e[0], e[1]], a = 0, o = null, s = (e) => {
		let t = a;
		if (o && t < o.t + o.d) {
			let n = (t - o.t) / o.d, a = Math.min(1, (e - o.t) / o.d);
			for (let e = 0; e < 2; e++) r[e] += o.d * (o.a[e] * (a - n) + (o.b[e] - o.a[e]) * (Si(a) - Si(n)));
			t = Math.min(e, o.t + o.d), i = a >= 1 ? [o.b[0], o.b[1]] : [o.a[0] + (o.b[0] - o.a[0]) * Ci(a), o.a[1] + (o.b[1] - o.a[1]) * Ci(a)], a >= 1 && (o = null);
		}
		e > t && !o && (r = [r[0] + i[0] * (e - t), r[1] + i[1] * (e - t)]), a = e;
	};
	for (let e of t) {
		if (e.t >= n) break;
		s(e.t), e.ramp > 0 ? o = {
			t: e.t,
			d: e.ramp,
			a: [i[0], i[1]],
			b: [e.v[0], e.v[1]]
		} : (i = [e.v[0], e.v[1]], o = null);
	}
	return s(n), r;
}
var Ti = 48;
function Ei(e, t, n, r, i, a) {
	let o = d(n), s = [
		p(o, [0, 0]),
		p(o, [i, 0]),
		p(o, [0, a]),
		p(o, [i, a])
	], c = (e) => {
		let t = r[e];
		if (!(t && t > 0)) return [0];
		let n = Math.min(...s.map((t) => t[e])), i = Math.max(...s.map((t) => t[e])), a = Math.floor(n / t) - 1, o = Math.floor(i / t) + 1;
		if (o - a + 1 > Ti) {
			let e = Math.floor((a + o) / 2);
			a = e - Ti / 2, o = e + Ti / 2 - 1;
		}
		let c = [];
		for (let e = a; e <= o; e++) c.push(e * t);
		return c;
	}, l = li(e), u = "";
	for (let e of c(1)) for (let t of c(0)) u += `<use href="#${l}" x="${j(t)}" y="${j(e)}"/>`;
	return `<defs><g id="${l}">${t}</g></defs>${u}`;
}
var Di = [
	"normal",
	"multiply",
	"screen",
	"overlay",
	"darken",
	"lighten",
	"color-dodge",
	"color-burn",
	"hard-light",
	"soft-light",
	"difference",
	"exclusion",
	"hue",
	"saturation",
	"color",
	"luminosity"
], Oi = [
	"scene",
	"screen",
	"local"
], ki = {
	radius: 12,
	color: "#fff6b0",
	strength: .9
};
function Ai(e) {
	return e ? !!(e.blur && e.blur > 0) || e.glow !== void 0 || e.brightness !== void 0 && e.brightness !== 1 || e.saturate !== void 0 && e.saturate !== 1 : !1;
}
function ji(e, t, n) {
	let r = "", i = "SourceGraphic", a = 0, o = (e) => {
		let t = `r${a++}`;
		r += e.replace("IN", i).replace("OUT", t), i = t;
	};
	if (t.saturate !== void 0 && t.saturate !== 1 && o(`<feColorMatrix in="IN" type="saturate" values="${j(Math.max(0, t.saturate))}" result="OUT"/>`), t.brightness !== void 0 && t.brightness !== 1) {
		let e = j(Math.max(0, t.brightness));
		o(`<feComponentTransfer in="IN" result="OUT"><feFuncR type="linear" slope="${e}"/><feFuncG type="linear" slope="${e}"/><feFuncB type="linear" slope="${e}"/></feComponentTransfer>`);
	}
	if (t.blur && t.blur > 0 && o(`<feGaussianBlur in="IN" stdDeviation="${j(t.blur)}" result="OUT"/>`), t.glow !== void 0) {
		let e = typeof t.glow == "number" ? { radius: t.glow } : t.glow, n = Math.max(0, e.radius ?? ki.radius), a = ci(e.color, ki.color), o = v(e.strength ?? ki.strength, 0, 1);
		r += `<feGaussianBlur in="${i}" stdDeviation="${j(n / 2)}" result="gb"/><feComponentTransfer in="gb" result="ga"><feFuncA type="linear" slope="3"/></feComponentTransfer><feFlood flood-color="${a}" flood-opacity="${j(o)}"/><feComposite in2="ga" operator="in" result="g1"/><feMerge><feMergeNode in="g1"/><feMergeNode in="${i}"/></feMerge>`;
	}
	let s = t.glow === void 0 ? 0 : typeof t.glow == "number" ? t.glow : t.glow.radius ?? ki.radius, c = 3 * (t.blur ?? 0) + 1.6 * s + 2, l = (e) => n && n[e] > 0 ? v(c / n[e], .1, 20) : .5, [u, d] = [l(0), l(1)];
	return `<filter id="${li(e)}" x="${j(-u * 100)}%" y="${j(-d * 100)}%" width="${j((1 + 2 * u) * 100)}%" height="${j((1 + 2 * d) * 100)}%" color-interpolation-filters="sRGB">${r}</filter>`;
}
function Mi(e, t, n) {
	return `<clipPath id="${li(e)}" clipPathUnits="userSpaceOnUse" transform="${M(n)}">${t}</clipPath>`;
}
function Ni(e, t, n) {
	return `<mask id="${li(e)}"><g transform="${M(n)}">${t}</g></mask>`;
}
var Pi = (e, t) => `${e}-${li(t)}`;
//#endregion
//#region ../../../../../../private/tmp/pencil-animestudio-source/packages/core/src/scene/tracks.ts
function Fi(e, t) {
	let n = Zn(e);
	if (!n) return 40;
	let r = n[3] - t[1];
	return Math.max(4, r > 0 ? r / 2 : (n[3] - n[1]) / 2);
}
var Ii = class {
	initial;
	keys = [];
	cached;
	constructor(e) {
		this.initial = e;
	}
	valueAt(e) {
		return this.keys.length ? (this.cached ??= I(this.keys), se(this.cached, e)) : this.initial;
	}
	takeOver(e) {
		let t = this.keys.filter((t) => t.t < e - 1e-9 || t.t <= e + 1e-9 && t.ease !== "step");
		return t.length === this.keys.length ? !1 : (this.keys = t, this.cached = void 0, !0);
	}
	transition(e, t, n, r, i = this.valueAt(e)) {
		this.takeOver(e), n > 0 && i !== void 0 ? (this.keys.push({
			t: e,
			v: i,
			ease: "linear"
		}), this.keys.push({
			t: e + n,
			v: t,
			ease: r
		})) : (i !== void 0 && !this.keys.length && e > 0 && this.keys.push({
			t: 0,
			v: i,
			ease: "step"
		}), this.keys.push({
			t: e,
			v: t,
			ease: "step"
		})), this.cached = void 0;
	}
	push(...e) {
		this.keys.push(...e), this.cached = void 0;
	}
	build() {
		if (this.keys.length) return I(this.keys);
	}
};
function Li(e, t) {
	switch (t.kind) {
		case "bone": return +(t.prop === "scaleX" || t.prop === "scaleY");
		case "part": {
			let n = e.parts[t.index];
			return t.prop === "opacity" ? 1 : n.type === "switch" ? null : void 0;
		}
		case "morph": return 0;
		case "ik": return t.prop === "mix" ? e.ik[t.index].mix : 0;
		case "behavior": return 1;
		case "physics": return e.physics[t.index].mix;
		case "control": return;
		case "deformer": return t.slot === 0 ? e.deformers[t.index].defaults[0] ?? 1 : 0;
	}
}
var Ri = (e, t) => e ?? t, zi = [
	1 / 3,
	0,
	2 / 3,
	1 / 3
], Bi = [
	1 / 3,
	2 / 3,
	2 / 3,
	1
], Vi = .35, Hi = 1.3, Ui = .3, Wi = 1.8;
function Gi(e, t) {
	let n = typeof t == "string" ? t : t && typeof t == "object" && !Array.isArray(t) ? Object.entries(t).sort((e, t) => t[1] - e[1])[0]?.[0] : void 0, r = e.views[(n ?? "profile").replace(/^~/, "")] ?? e.views.profile;
	return r === void 0 ? 1 : Math.max(Vi, Math.abs(Math.sin(r * Math.PI / 180)));
}
function Ki(e) {
	return Array.isArray(e) ? e : e.mouthCues;
}
function qi(e, t, n, r) {
	return e === "caption" ? t === "place" ? [70, r - 130] : t === "impact" ? [n / 2, 200] : [n / 2, r * .42] : [n / 2, r / 2];
}
function Ji(e, t, n = .06) {
	let r = [{
		t,
		v: { X: 1 },
		ease: "step"
	}], i = { X: 1 };
	for (let a of e) {
		let e = t + a.start, o = Math.max(0, a.end - a.start), s = Math.min(n, o / 2), c = { [a.value]: 1 };
		r.push({
			t: e,
			v: i,
			ease: "linear"
		}), r.push({
			t: e + s,
			v: c,
			ease: "linear"
		}), i = c;
	}
	let a = t + (e.length ? e[e.length - 1].end : 0);
	return r.push({
		t: a,
		v: i,
		ease: "linear"
	}, {
		t: a + n,
		v: { X: 1 },
		ease: "linear"
	}), r;
}
function Yi(e) {
	return {
		x: e.x ?? 0,
		y: e.y ?? 0,
		rotation: e.rotation ?? 0,
		scale: e.scale ?? 1,
		opacity: e.opacity ?? 1,
		flip: e.flip ?? !1,
		z: e.z ?? 0
	};
}
var Xi = (e, t) => e === void 0 ? t : e === !0 ? 2 : e === !1 ? 1 : Math.max(1, Math.round(e));
function Zi(e, t) {
	let n = e.controls[t];
	if (!n || n.type !== "pose") return;
	let r = Object.keys(n.poses);
	if (t === "view" && e.rig3d) for (let t of Object.keys(e.rig3d.views)) r.includes(t) || r.push(t);
	return r;
}
function Qi(e, t, n, r) {
	let i = Zi(e, t);
	if (!i || n == null) return;
	let a = typeof n == "string" ? [n] : typeof n == "object" && !Array.isArray(n) ? Object.keys(n) : void 0, o = i.join(", ") || "none";
	if (!a) throw new V(`the "${t}" control takes a pose name or { name: weight } weights, not ${JSON.stringify(n)}. Valid: ${o}.`, r);
	for (let n of a) {
		if (i.includes(n)) continue;
		let a = n.startsWith("~") && i.includes(n.slice(1)) ? ` The "${t}" control has no mirrored drawings: use "${n.slice(1)}" and turn the actor round with its "flip" (or a "face" action).` : "";
		throw new V(`"${n}" is not a pose of the "${t}" control of "${e.name}". Valid: ${o}.${a}`, r);
	}
}
function $i(e, t) {
	let n = (e) => e === void 0 ? void 0 : typeof e == "string" ? {
		art: Jt(e),
		space: "scene"
	} : {
		art: Jt(e.art),
		space: e.space ?? "scene"
	}, r = {
		...e.blend && e.blend !== "normal" ? { blend: e.blend } : {},
		...Ai(e.filter) ? { filter: e.filter } : {},
		...e.clip === void 0 ? {} : { clip: n(e.clip) },
		...e.mask === void 0 ? {} : { mask: n(e.mask) }
	}, i = r.filter && t ? Zn(t) : void 0;
	return i && (r.size = [i[2] - i[0], i[3] - i[1]]), Object.keys(r).length ? r : void 0;
}
//#endregion
//#region ../../../../../../private/tmp/pencil-animestudio-source/packages/core/src/scene/context.ts
function ea(e, t, n) {
	let { rigCache: r, actorBuffers: i, actorIds: a } = e, o = i.get(t);
	if (!o) throw new V(`unknown actor "${t}". Known actors: ${[...a].join(", ") || "none"}.`, n);
	return {
		buffers: o,
		rig: r.get(t)
	};
}
function ta(e, t, n, r) {
	if (n) {
		let i = e.controls[n];
		if (!i || i.type !== t) throw new V(`"${n}" is not a ${t} control of "${e.name}"`, r);
		return n;
	}
	let i = Object.values(e.controls).find((e) => e.type === t);
	if (!i) throw new V(`character "${e.name}" has no ${t} control`, r);
	return i.name;
}
function na(e, t, n, r, i, a, o) {
	let { rigCache: c, channelBuffer: l } = e, u = l(t, `controls.${n}`), d = c.get(t), f = n === "view" ? d?.rig3d : void 0;
	if (f && d && a > 0 && typeof r == "string" && r in f.views) {
		let e = u.valueAt(i) ?? ("view" in d.controls ? Li(d, Pr(d, "controls.view")) : void 0), t = (typeof e == "string" ? e : e && typeof e == "object" && !Array.isArray(e) ? Object.entries(e).sort((e, t) => t[1] - e[1])[0]?.[0] : void 0) ?? "profile";
		if (t && t in f.views && t !== r) {
			let e = f.views[t], n = f.views[r], c = [
				[t, e],
				...Object.entries(f.views).filter(([, t]) => (t - e) * (t - n) < 0).sort((t, n) => Math.abs(t[1] - e) - Math.abs(n[1] - e)),
				[r, n]
			], l = s(o), d = (e) => {
				let t = 0, n = 1;
				for (let r = 0; r < 24; r++) {
					let r = (t + n) / 2;
					l(r) < e ? t = r : n = r;
				}
				return i + n * a;
			};
			u.transition(i, t, 0, "step", t);
			for (let t = 1; t < c.length; t++) u.push({
				t: d(((c[t - 1][1] + c[t][1]) / 2 - e) / (n - e)),
				v: c[t][0],
				ease: "step"
			});
			return;
		}
	}
	let p = (e) => typeof e == "string" ? { [e]: 1 } : e && typeof e == "object" && !Array.isArray(e) ? e : {};
	u.transition(i, p(r), a, o, p(u.valueAt(i)));
}
//#endregion
//#region ../../../../../../private/tmp/pencil-animestudio-source/packages/core/src/fall.ts
var ra = (e) => Math.round(e * 1e3) / 1e3, ia = (e, t) => {
	let n = Math.cos(e * c), r = Math.sin(e * c);
	return [t[0] * n - t[1] * r, t[0] * r + t[1] * n];
};
function aa(e) {
	let t = 0;
	for (let n of e.bones) {
		let e = n.setupWorld;
		t = Math.min(t, e[5], p(e, [n.length, 0])[1]);
	}
	return -t || 200;
}
function oa(e, t) {
	let n = e.anchors.hip;
	if (n) return [n.at[0], n.at[1]];
	let r = e.rig3d ? e.rig3d.sideIk.map((t) => e.ik[t]) : e.ik.filter((e) => e.bones.length >= 2 && Math.abs(e.restTarget[1]) <= .1 * t);
	if (!r.length) return [0, -Math.round(t * .4)];
	let i = 0, a = 0;
	for (let t of r) {
		let n = e.bones[t.bones[0]].setupWorld;
		i += n[4], a += n[5];
	}
	return [i / r.length, a / r.length];
}
function sa(e, t) {
	if (!e) return t;
	let n = ia(e.rot, [t[0] - e.pivot[0], t[1] - e.pivot[1]]);
	return [e.pivot[0] + n[0], e.pivot[1] + n[1]];
}
function ca(e, t) {
	let n = e.rig3d, r = (n.views[t ?? "profile"] ?? n.views.profile ?? 90) * c, i = n.pitch * c, a = Math.cos(r), o = Math.sin(r), s = n.bones[0], l = ot(s.from, r, i), u = e.bones[s.index].setupWorld, d = (e) => {
		let t = ot(e, r, i);
		return [u[4] + t[0] - l[0], u[5] + t[1] - l[1]];
	};
	return {
		point: d,
		ellipsoid: (e, t, r) => {
			let i = n.byIndex.get(e);
			if (i === void 0) return;
			let s = n.bones[i].from;
			return {
				centre: d([
					s[0] + t[0],
					s[1] + t[1],
					s[2] + t[2]
				]),
				hx: Math.hypot(r[0] * a, r[2] * o),
				hy: r[1]
			};
		},
		c: a,
		s: o
	};
}
function la(e, t, n = 0) {
	let r = ia(-n, t), i = Math.hypot(r[0] * e.hx, r[1] * e.hy), a = i > 0 ? ia(n, [r[0] * e.hx * e.hx / i, r[1] * e.hy * e.hy / i]) : [0, 0];
	return [e.centre[0] + a[0], e.centre[1] + a[1]];
}
function ua(e, t, n, r) {
	let i = e.rig3d;
	if (!i?.torso.length) return;
	let a = ca(e, n), o = t === "back" ? -1 : 1, s = (e, t) => o * (e * a.c + t * a.s), c = 0, l = [];
	for (let e of i.torso) {
		let t = a.ellipsoid(e.bone, e.at, e.radii), n = i.byIndex.get(e.bone);
		if (!t || n === void 0) continue;
		let o = i.bones[n].from;
		c = Math.max(c, s(o[0] + e.at[0], o[2] + e.at[2]) + Math.hypot(e.radii[0] * a.c, e.radii[2] * a.s)), l.push(la(t, r));
	}
	let u = i.torsoGap ?? 0;
	for (let e of i.clear) {
		let t = i.byIndex.get(e.upper), n = i.byIndex.get(e.lower);
		if (!(t === void 0 || n === void 0)) for (let [e, o] of [
			[i.bones[t].from, 2 * u],
			[i.bones[n].from, u],
			[i.bones[n].to, u]
		]) {
			c = Math.max(c, s(e[0], e[2]) + o);
			let t = a.point(e);
			l.push([t[0] + r[0] * o, t[1] + r[1] * o]);
		}
	}
	return c > 0 ? {
		depth: c,
		points: l
	} : void 0;
}
function da(e, t, n, r) {
	let i = e.rig3d, a = e.anchors.head?.bone ?? e.boneIndex.get("head");
	if (!i || a === void 0 || !i.bones.length) return;
	let o = ca(e, t), s, c = -Infinity;
	for (let e of i.keepOut) {
		if (e.bone !== a) continue;
		let t = o.ellipsoid(e.bone, e.at, e.radii);
		if (!t) continue;
		let i = la({
			...t,
			centre: sa(r, t.centre)
		}, n, r?.rot ?? 0), l = n[0] * i[0] + n[1] * i[1];
		l > c && ([c, s] = [l, i]);
	}
	return s;
}
function fa(e, t = {}) {
	let n = t.dir ?? 1, [r, i] = Array.isArray(t.scale) ? t.scale : [t.scale ?? 1, t.scale ?? 1], a = aa(e), o = t.hip ?? oa(e, a), s = t.head ?? (e.anchors.head ? [e.anchors.head.at[0], e.anchors.head.at[1]] : [0, -a * .85]), l = (e) => Math.atan2(e[0] - o[0], -(e[1] - o[1])) * 180 / Math.PI, u = t.neck === null ? void 0 : t.neck === void 0 ? e.boneIndex.get("neck") ?? e.anchors.head?.bone ?? e.boneIndex.get("head") : e.boneIndex.get(t.neck), d = u === void 0 ? void 0 : e.bones[u], f = d?.limits ? [Math.max(-60, d.limits[0]), Math.min(60, d.limits[1])] : [-60, 60], p = d && [d.setupWorld[4], d.setupWorld[5]], m = (e) => p ? {
		pivot: p,
		rot: e
	} : void 0, h = p ? v(-l(s), f[0], f[1]) : 0, g = sa(m(h), s), _ = l(g), y = [g[0] - o[0], g[1] - o[1]], b = Math.hypot(y[0], y[1]) || 1, x = [y[1] / b, -y[0] / b], S = (t.side ?? "back") === "back", C = S ? "back" : "front", w = S ? x : [-x[0], -x[1]], T = t.depth === void 0 ? ua(e, C, t.view, w) : void 0, E = t.depth ?? T?.depth ?? Math.min(34, a * .12) * .7, D = [o[0] + w[0] * E, o[1] + w[1] * E], O = (e) => (y[0] * (e[0] - o[0]) + y[1] * (e[1] - o[1])) / b, k = (e, t) => w[0] * (e[0] - D[0]) + w[1] * (e[1] - D[1]) - O(e) * Math.tan(t * c), A = (e) => Math.atan2(w[0] * (e[0] - D[0]) + w[1] * (e[1] - D[1]), O(e)) * 180 / Math.PI, j = 0, M = (T?.points ?? []).filter((e) => O(e) > .25 * b);
	M.length && (j = v(Math.max(...M.map(A)), 0, 30));
	let N = h;
	if (t.skull !== !1) {
		let n = (n) => {
			if (typeof t.skull != "number") return da(e, t.view, w, m(n));
			let r = sa(m(n), s);
			return [r[0] + w[0] * t.skull, r[1] + w[1] * t.skull];
		}, r = (e) => {
			let t = n(e);
			return t ? k(t, j) : 0;
		};
		if (p && r(h) > 0) {
			let e = r(h + 1) < r(h) ? 1 : -1, t = e > 0 ? f[1] : f[0];
			if (e * (t - h) > 0) if (r(t) > 0) N = t;
			else {
				let e = h, n = t;
				for (let t = 0; t < 30; t++) {
					let t = (e + n) / 2;
					r(t) > 0 ? e = t : n = t;
				}
				N = n;
			}
		}
		let i = n(N);
		i && r(N) > .5 && O(i) > 0 && (j = Math.min(45, Math.max(j, A(i))));
	}
	let ee;
	if (d && Math.abs(N) > 1) {
		let n = e.rig3d, r = t.view !== void 0 && n?.byIndex.has(d.index) && n.views[t.view] !== void 0 ? n.views[t.view] * c : void 0;
		ee = r === void 0 ? {
			bone: d.id,
			rotation: ra(N)
		} : {
			bone: d.id,
			rotation: ra(N * Math.sin(r)),
			...Math.abs(N * Math.cos(r)) > .5 ? { spread: ra(N * Math.cos(r)) } : {}
		};
	}
	let P = ra(S ? -n * (90 + _ - j) : n * (90 - _ - j));
	return {
		rotation: P,
		contact: D,
		normal: x,
		offset: ia(P, [D[0] * n * r, D[1] * i]),
		head: g,
		hip: o,
		depth: E,
		tilt: ra(j),
		...ee ? { neck: ee } : {}
	};
}
function pa(e) {
	let t = e.boneIndex.get("ground");
	return t === void 0 ? [] : e.parts.filter((e) => {
		let n = e.type === "rigid" || e.type === "switch" || e.type === "morph" ? [e.bone] : e.type === "hose" ? e.bones : e.type === "skinned" ? e.influences : e.type === "hull" ? e.points.map((e) => e.bone) : [];
		return n.length > 0 && n.every((e) => e === t);
	}).map((e) => e.id);
}
var ma = aa;
function ha(e) {
	let t = I(e.map(([e, t]) => ({
		t: e,
		v: t
	})));
	return (e) => se(t, v(e, 0, 1));
}
var ga = ha([
	[0, 0],
	[.094, .067],
	[.235, .33],
	[.53, .73],
	[.82, .93],
	[1, 1]
]), _a = ha([
	[0, 0],
	[.25, .06],
	[.5, .25],
	[.75, .6],
	[1, 1]
]), va = .83, ya = .07, ba = 1 / 60;
function xa(e, t, n) {
	let r = [];
	for (let n = e; n < t - 1e-9; n += ba) r.push(n);
	return r.push(t, ...n.filter((n) => n > e && n < t)), [...new Set(r.map((e) => Math.round(e * 1e6) / 1e6))].sort((e, t) => e - t);
}
function Sa(e) {
	let { at: t, dir: n, away: r, pose: i } = e, [a, o] = e.scale, s = e.duration, c = i.contact, l = (e, t = 1, r = 1) => ia(e, [c[0] * n * a * t, c[1] * o * r]), u = e.rotation, d = i.rotation, f = e.distance > 0 || e.hop > 0, p = e.staged ? u + (d - u) * va : d, m = [e.x + l(u)[0], e.y + l(u)[1]], h = Math.max(0, e.floor - m[1]), g = .15, _ = 2 * Math.exp(-2) / (1 - Math.exp(-2)), y = .5 * h + e.distance, b = y / (1 + _ * g / (2 * s)), x = y - b, S = (e) => {
		if (e <= t + s) return b * ((1 - Math.exp(-2 * (e - t) / s)) / (1 - Math.exp(-2)));
		let n = v((e - t - s) / g, 0, 1);
		return b + x * (1 - (1 - n) * (1 - n));
	}, C = e.velocity ?? 0, w = s / 2, T = C * Math.exp(-s / w), E = (e) => {
		if (e <= t + s) return C * w * (1 - Math.exp(-(e - t) / w));
		let n = v((e - t - s) / g, 0, 1);
		return C * w * (1 - Math.exp(-s / w)) + T * g / 2 * (1 - (1 - n) * (1 - n));
	}, D = (e) => r * S(e) + E(e), O = f ? ga : _a, k = Math.sign(d - u) || -1, A = (t) => e.spin ? k * 360 * (1 - (1 - t) * (1 - t)) : 0, j = (e) => u + (p - u) * O(e / s), M = e.hop > 0 ? .2 * s : 0, N = l(j(M)), ee = l(u), P = M > 0 ? N[0] - ee[0] : 0, F = M > 0 ? Math.max(0, e.floor - (e.y + N[1])) : h, te = s - M, ne = 0, re = 0;
	if (e.hop > 0) {
		let t = Math.max(1e-6, h + e.hop - F), n = te / (1 + Math.sqrt(1 + F / t));
		re = 2 * t / (n * n), ne = re * n;
	} else re = 2 * F / (te * te);
	let I = (n) => {
		let r = n - t;
		if (r < M) return null;
		let i = r - M;
		return [m[0] + D(n) + P, e.floor - Math.max(0, F + ne * i - re * i * i / 2)];
	}, L = t + s, ie = L + (e.staged ? ya : 0), ae = ie + .05, R = f ? .26 : .2, z = ae + R, oe = .1, se = z + oe, ce = e.height * (f ? .06 : .035), le = ce * .25, ue = f ? 6 : 4, de = se + .15, fe = ha([
		[0, 0],
		[(ie + .035 - L) / (de - L), 1],
		[(ae + .02 - L) / (de - L), .5],
		[(ae + R / 2 - L) / (de - L), -.3],
		[(z - L) / (de - L), 0],
		[(z + .035 - L) / (de - L), .35],
		[1, 0]
	]), pe = {
		x: [],
		y: [],
		rotation: [],
		scale: []
	};
	for (let n of xa(t, de, [
		L,
		ie,
		ae,
		z,
		se
	])) {
		let r, i = 0, c;
		if (n <= L) {
			let i = (n - t) / s;
			if (r = j(n - t) + A(i), c = I(n), !c) {
				let t = l(r);
				c = [e.x + D(n) + t[0], e.y + t[1]];
			}
		} else {
			r = n <= ie ? p + (d - p) * ((n - L) / ya) ** 2 : n > ae && n <= z ? d - Math.sign(d) * ue * Math.sin(Math.PI * (n - ae) / R) : n > z && n <= se ? d - Math.sign(d) * 1.5 * Math.sin(Math.PI * (n - z) / oe) : d;
			let t = n > ae && n < z ? 4 * ce * ((n - ae) / R) * (1 - (n - ae) / R) : n > z && n < se ? 4 * le * ((n - z) / oe) * (1 - (n - z) / oe) : 0;
			e.squash && (i = fe((n - L) / (de - L))), c = [m[0] + D(n) + P, e.floor - t];
		}
		let u = 1 - .12 * i, f = 1 + .12 * i, h = l(r, u, f);
		pe.x.push({
			t: n,
			v: c[0] - h[0],
			ease: "linear"
		}), pe.y.push({
			t: n,
			v: c[1] - h[1],
			ease: "linear"
		}), pe.rotation.push({
			t: n,
			v: r,
			ease: "linear"
		}), e.spin && n === L && pe.rotation.push({
			t: L + 1e-6,
			v: p,
			ease: "step"
		}), e.squash && n >= L && pe.scale.push({
			t: n,
			v: [a * u, o * f],
			ease: "linear"
		});
	}
	return {
		...pe,
		land: L,
		flat: ie,
		end: de
	};
}
function Ca(e) {
	let t = aa(e), n = e.rig3d ? e.rig3d.sideIk.map((t) => e.ik[t]) : e.ik.filter((e) => e.bones.length >= 2 && Math.abs(e.restTarget[1]) <= .1 * t), r = new Set(n.map((t) => e.bones[t.bones[0]].parent));
	if (r.size !== 1) return;
	let i = [...r][0];
	return i === void 0 || i < 0 ? void 0 : e.bones[i].id;
}
var wa = ha([
	[0, 0],
	[.2, .06],
	[.6, .62],
	[.85, .94],
	[1, 1]
]), Ta = ha([
	[0, 0],
	[.15, .04],
	[.55, .62],
	[.82, 1.04],
	[1, 1]
]), Ea = ha([
	[0, 0],
	[.18, .03],
	[.5, .45],
	[.74, 1.06],
	[1, 1]
]), Da = .5;
function Oa(e) {
	let [t, n] = e.scale, r = {
		x: [],
		y: [],
		rotation: [],
		scale: [],
		hipsY: [],
		seated: e.at
	}, i = e.at + e.duration;
	if (!e.hipBone) {
		let a = e.pose.contact;
		for (let o of xa(e.at, i, [])) {
			let i = e.rotation * (1 - Ea((o - e.at) / e.duration)), s = ia(i, [a[0] * e.dir * t, a[1] * n]);
			r.rotation.push({
				t: o,
				v: i,
				ease: "linear"
			}), r.y.push({
				t: o,
				v: e.floor - Math.max(0, s[1]),
				ease: "linear"
			}), r.x.push({
				t: o,
				v: e.x,
				ease: "linear"
			});
		}
		return r;
	}
	let [a, o] = e.pose.hip, s = ia(e.rotation, [a * e.dir * t, o * n]), l = e.x + s[0], u = e.y + s[1], d = Math.max(0, -o * .5), f = e.floor + (o + d) * n, p = e.at + e.duration * Da, m = (e) => u + (f - u) * Math.min(1, Math.max(0, (e - .2) / .8)) ** 1.5, h = (r, i, s) => {
		let c = ia(r, [a * e.dir * t, (o + s) * n]);
		return [l - c[0], i - c[1]];
	}, g = (t) => e.floor - .12 * -o * n * Math.abs(Math.sin(t * c)), _ = (e, t) => {
		let r = h(e, t, 0)[1] - g(e), i = Math.cos(e * c) * n;
		return r > 0 && i > 1e-6 ? Math.min(d, r / i) : 0;
	}, v = _(0, f), y = h(0, f, v);
	for (let t of xa(e.at, i, [p])) {
		let n, a, o;
		if (t <= p) {
			let r = (t - e.at) / (p - e.at);
			n = e.rotation * (1 - wa(r));
			let i = m(r);
			a = _(n, i), i -= Math.max(0, h(n, i, a)[1] - g(n)), o = h(n, i, a);
		} else n = 0, a = v * (1 - Ta((t - p) / (i - p))), o = y;
		r.rotation.push({
			t,
			v: n,
			ease: "linear"
		}), r.x.push({
			t,
			v: o[0],
			ease: "linear"
		}), r.y.push({
			t,
			v: o[1],
			ease: "linear"
		}), r.hipsY.push({
			t,
			v: ra(a),
			ease: "linear"
		});
	}
	return r.hipsY.push({
		t: i + .001,
		v: 0,
		ease: "step"
	}), r.seated = p, r;
}
//#endregion
//#region ../../../../../../private/tmp/pencil-animestudio-source/packages/core/src/scene/fallActions.ts
function ka(e, t, n, r) {
	let { fallen: i } = e, a = i.get(t);
	if (a) throw new V(`"${t}" is down (fell at ${a.at}s): ${n} needs a getUp first`, r);
}
function Aa(e, t) {
	let { actorBuffers: n, actors: r } = e, i = n.get(t);
	return r.find((e) => e.id === t).ground ? i.lift ??= new Ii(0) : i.placement.y;
}
function ja(e, t, n, r) {
	let { actorBuffers: i } = e, a = i.get(t), o = [
		[a.placement.x, r.x],
		[Aa(e, t), r.y],
		[a.placement.rotation, r.rotation],
		[a.placement.scale, r.scale]
	];
	for (let [e, t] of o) t.length && (e.takeOver(n), e.push(...t));
}
function Ma(e, t, n, r) {
	let { actorBuffers: i } = e;
	if (!n.controls.view) return;
	let a = i.get(t).channels.get("controls.view")?.valueAt(r);
	if (typeof a == "string") return a;
	if (a && typeof a == "object" && !Array.isArray(a)) return Object.entries(a).sort((e, t) => t[1] - e[1])[0]?.[0];
}
function Na(e, t, n) {
	let { walkClips: r, fallen: i, channelBuffer: a } = e, { buffers: o, rig: s } = ea(e, t.actor, n), c = i.get(t.actor);
	if (c) throw new V(`"${t.actor}" is already down (fell at ${c.at}s): getUp first`, n);
	let l = o.mounts.filter((e) => e.t <= t.at + 1e-9).sort((e, t) => e.t - t.t).pop();
	if (l?.on) throw new V(`"${t.actor}" is riding "${l.on}": get off first (mount on: null), then fall`, n);
	for (let [e, r] of [["clip", t.clip], ["pose", t.pose]]) if (typeof r == "string" && !s.clips[r]) throw new V(`fall: unknown ${e === "clip" ? "flight" : "lying"} clip "${r}". Known clips: ${Object.keys(s.clips).join(", ") || "none"}.`, n);
	let u = t.side ?? "back", d = o.placement.flip.valueAt(t.at) ? -1 : 1, f = o.placement.scale.valueAt(t.at), p = Array.isArray(f) ? [Math.abs(f[0]), Math.abs(f[1])] : [Math.abs(f), Math.abs(f)], m = o.placement.x.valueAt(t.at), h = Aa(e, t.actor).valueAt(t.at), g = t.at > .02 ? (m - o.placement.x.valueAt(t.at - .02)) / .02 : 0, _ = u === "back" ? -d : d;
	if (t.from !== void 0) {
		if (t.from === t.actor) throw new V("fall: an actor cannot be thrown away from itself", n);
		let r = ea(e, t.from, n).buffers.placement.x.valueAt(t.at);
		Math.abs(m - r) > 1e-6 && (_ = m > r ? 1 : -1);
	}
	let v = ma(s) * p[1], y = t.distance ?? (t.from === void 0 ? 0 : .5 * v), b = t.height ?? (y > 0 ? .15 * v : 0), x = y > 0 || b > 0, S = t.duration ?? (x ? .85 : .45), C = t.clip === null ? void 0 : t.clip ?? (u === "back" && s.clips.knocked ? "knocked" : void 0), w = t.pose === null ? void 0 : t.pose ?? (u === "back" && s.clips.down ? "down" : void 0), T = fa(s, {
		dir: d,
		side: u,
		scale: p,
		view: Ma(e, t.actor, s, t.at)
	}), E = Sa({
		at: t.at,
		x: m,
		y: h,
		rotation: o.placement.rotation.valueAt(t.at),
		scale: p,
		floor: h,
		dir: d,
		away: _,
		pose: T,
		duration: S,
		distance: y,
		hop: b,
		height: v,
		spin: t.spin ?? !1,
		squash: t.squash ?? !0,
		staged: !!C,
		velocity: g
	});
	ja(e, t.actor, t.at, E), E.scale.length && o.placement.scale.push({
		t: E.end + .001,
		v: f,
		ease: "step"
	});
	for (let e of o.clips) r.has(e) && e.start <= t.at && e.end > t.at + .12 && (e.end = t.at + .12, e.fadeOut = Math.min(e.fadeOut, .12));
	let D = [], O = w && C ? .1 : .3;
	if (C) {
		let e = s.clips[C];
		D.push({
			clip: C,
			start: t.at,
			end: w ? E.land + O : Infinity,
			speed: e.duration / S,
			loop: !1,
			fadeIn: .04,
			fadeOut: O,
			layer: 0,
			blend: "override",
			weight: 1
		});
	}
	if (w && D.push({
		clip: w,
		start: E.land,
		end: Infinity,
		speed: 1,
		loop: s.clips[w].loop,
		fadeIn: O,
		fadeOut: .4,
		layer: 0,
		blend: "override",
		weight: 1
	}), o.clips.push(...D), T.neck) {
		let e = Math.max(t.at, E.land - .1);
		a(t.actor, `bones.${T.neck.bone}.rotation`).transition(e, T.neck.rotation, .2, "sineInOut"), T.neck.spread && a(t.actor, `bones.${T.neck.bone}.spread`).transition(e, T.neck.spread, .2, "sineInOut");
	}
	let k = pa(s);
	for (let e of k) a(t.actor, `parts.${e}.opacity`).transition(t.at, 0, x ? .1 : S * .6, "sineInOut");
	i.set(t.actor, {
		at: t.at,
		land: E.land,
		floor: h,
		dir: d,
		pose: T,
		scale: f,
		shadows: k,
		clips: D
	});
}
function Pa(e, t, n) {
	let { fallen: r, channelBuffer: i } = e, { buffers: a, rig: o } = ea(e, t.actor, n), s = r.get(t.actor);
	if (!s) throw new V(`"${t.actor}" is not down: getUp needs a fall before it`, n);
	if (typeof t.clip == "string" && !o.clips[t.clip]) throw new V(`getUp: unknown clip "${t.clip}". Known clips: ${Object.keys(o.clips).join(", ") || "none"}.`, n);
	let c = t.duration ?? 1.2, l = a.placement.scale.valueAt(t.at), u = Array.isArray(l) ? [Math.abs(l[0]), Math.abs(l[1])] : [Math.abs(l), Math.abs(l)], d = Ca(o), f = Oa({
		at: t.at,
		duration: c,
		x: a.placement.x.valueAt(t.at),
		y: Aa(e, t.actor).valueAt(t.at),
		floor: s.floor,
		rotation: a.placement.rotation.valueAt(t.at),
		scale: u,
		dir: s.dir,
		pose: s.pose,
		...d ? { hipBone: d } : {}
	});
	if (ja(e, t.actor, t.at, f), d && f.hipsY.length) {
		let e = i(t.actor, `bones.${d}.y`), n = e.valueAt(t.at);
		e.takeOver(t.at), n !== void 0 && t.at > 0 && !e.keys.some((e) => e.t < t.at - 1e-9) && e.push({
			t: 0,
			v: n,
			ease: "step"
		}), e.push({
			...f.hipsY[0],
			ease: "step"
		}, ...f.hipsY.slice(1));
	}
	if (JSON.stringify(l) !== JSON.stringify(s.scale)) {
		let e = s.scale, n = Math.min(.15, c);
		a.placement.scale.transition(t.at, Array.isArray(e) ? e : [e, e], n, "sineInOut"), Array.isArray(e) || a.placement.scale.push({
			t: t.at + n + .001,
			v: e,
			ease: "step"
		});
	}
	let p = t.clip === null ? void 0 : t.clip ?? (o.clips.rise ? "rise" : void 0), m = p ? Math.min(.15, c * .3) : c * .55;
	for (let e of s.clips) e.end > t.at + m && (e.end = t.at + m, e.fadeOut = Math.min(m, Math.max(.05, t.at + m - e.start)));
	if (p) {
		let e = o.clips[p];
		a.clips.push({
			clip: p,
			start: t.at,
			end: t.at + c + .2,
			speed: e.duration / c,
			loop: !1,
			fadeIn: m,
			fadeOut: .2,
			layer: 0,
			blend: "override",
			weight: 1
		});
	}
	s.pose.neck && (i(t.actor, `bones.${s.pose.neck.bone}.rotation`).transition(t.at, 0, c * .5, "sineInOut"), s.pose.neck.spread && i(t.actor, `bones.${s.pose.neck.bone}.spread`).transition(t.at, 0, c * .5, "sineInOut"));
	for (let e of s.shadows) i(t.actor, `parts.${e}.opacity`).transition(t.at + c * .7, 1, c * .3, "sineInOut");
	r.delete(t.actor);
}
//#endregion
//#region ../../../../../../private/tmp/pencil-animestudio-source/packages/core/src/fxlib.ts
var Fa = [
	"fire",
	"smoke",
	"splash",
	"explosion",
	"beam",
	"magicCircle",
	"shockwave",
	"lightning"
], Ia = {
	fire: 3,
	smoke: 3,
	splash: .9,
	explosion: 1.4,
	beam: 1.8,
	magicCircle: 3,
	shockwave: .6,
	lightning: .5
}, La = {
	fire: "origin",
	smoke: "origin",
	splash: "origin",
	explosion: "origin",
	beam: "body",
	magicCircle: "origin",
	shockwave: "body",
	lightning: "origin"
}, Ra = {
	fire: "over",
	smoke: "over",
	splash: "over",
	explosion: "over",
	beam: "over",
	magicCircle: "behind",
	shockwave: "over",
	lightning: "over"
}, za = (e) => Fa.includes(e), Ba = s("easeOut"), Va = s("sineOut"), H = (e) => {
	let t = Math.round(e * 10) / 10;
	return t === 0 ? "0" : String(t);
}, Ha = (e) => String(Math.round(v(e, 0, 1) * 1e3) / 1e3), Ua = (e, t, n) => Math.sin(e * t + n) * .6 + Math.sin(e * t * 1.73 + n * 2.1) * .4, Wa = (e, t, n) => n <= 0 ? "" : `M${H(e - n)} ${H(t)}a${H(n)} ${H(n)} 0 1 0 ${H(2 * n)} 0a${H(n)} ${H(n)} 0 1 0 ${H(-2 * n)} 0Z`;
function Ga(e, t, n, r, i, a = n * .45) {
	let o = e + i, s = t - r;
	return `M${H(e - n)} ${H(t)} C${H(e - n * 1.02)} ${H(t - r * .42)} ${H(e - n * .42 + i * .6)} ${H(t - r * .7)} ${H(o)} ${H(s)} C${H(e + n * .42 + i * .6)} ${H(t - r * .7)} ${H(e + n * 1.02)} ${H(t - r * .42)} ${H(e + n)} ${H(t)} C${H(e + n)} ${H(t + a)} ${H(e - n)} ${H(t + a)} ${H(e - n)} ${H(t)}Z`;
}
function Ka(e, t, n, r, i, a) {
	let o = "";
	for (let s = 0; s < n * 2; s++) {
		let c = s / (n * 2) * Math.PI * 2 + (a() - .5) * .15, l = s % 2 ? r * (.85 + a() * .3) : i * (.75 + a() * .45);
		o += `${s ? "L" : "M"}${H(e + Math.cos(c) * l)} ${H(t + Math.sin(c) * l)}`;
	}
	return o + "Z";
}
function qa(e, t, n, r, i) {
	return e.filter((e) => e.r > .5 && e.o > .01).map((e) => `<g${e.o < 1 ? ` opacity="${Ha(e.o)}"` : ""}><path d="${Wa(e.x, e.y, e.r)}" fill="${n}" stroke="${r}" stroke-width="${H(i)}"/><path d="${Wa(e.x - e.r * .17, e.y - e.r * .2, e.r * .78)}" fill="${t}"/></g>`).join("");
}
var Ja = (e, t, n, r, i, a) => [e + n * a, t + r * a + .5 * i * a * a];
function Ya(e, t, n, r, i) {
	let a = Math.hypot(r, i) || 1, o = r / a, s = i / a;
	return [
		[1, 0],
		[.7, .7],
		[0, 1],
		[-.9, .6],
		[-2.4, 0],
		[-.9, -.6],
		[0, -1],
		[.7, -.7]
	].map(([r, i], a) => `${a ? "L" : "M"}${H(e + (r * o - i * s) * n)} ${H(t + (r * s + i * o) * n)}`).join("") + "Z";
}
var Xa = (e, t = "") => e ? `<g${t ? " " + t : ""}>${e}</g>` : "", Za = [
	[
		0,
		40,
		170,
		0
	],
	[
		-28,
		26,
		112,
		-15
	],
	[
		28,
		26,
		120,
		15
	],
	[
		-46,
		15,
		58,
		-28
	],
	[
		46,
		15,
		54,
		28
	]
];
function Qa(e, t, n) {
	let r = O(n.seed), i = n.fill ?? "#ff6a1f", a = n.fill ? R(n.fill, "#3a0a06", .35) : "#d42a1c", o = n.fill ? R(n.fill, "#ffffff", .45) : "#ffae2e", s = n.fill ? R(n.fill, "#ffffff", .82) : "#fff2b8", c = Ba(v(t / .35, 0, 1)) * (.25 + .75 * Ba(v((1 - e) / .15, 0, 1)));
	if (c <= .01) return "";
	let l = 7 * Math.sin(t * 1.9 + r() * 6), u = Za.map(() => ({
		p: r() * 6.28,
		q: r() * 6.28,
		fh: 7 + r() * 4,
		fl: 5 + r() * 3
	})), d = (e, n, r, i) => Za.map(([a, o, s, d], f) => {
		let p = u[f], m = s * r * c * (1 + .17 * Ua(t, p.fh, p.p + i)), h = (d + l + 11 * Ua(t, p.fl, p.q + i)) * r * c;
		return Ga(a * e * (.7 + .3 * c), 0, o * n * (.75 + .25 * c), m, h, o * n * .35);
	}).join(""), f = `fire${n.seed}`, p = Array.from({ length: 3 }, (e, n) => {
		let r = (t * 1.5 + n / 3 + u[n].p) % 1, o = (n - 1) * 22 + l * 1.5 + 8 * Math.sin(t * 5 + n * 2), s = -(120 + r * 90) * c, d = 15 * (1 - r) * c;
		return d > 1 ? `<path d="${Ga(o, s, d * .55, d * 2, 4 * Math.sin(t * 7 + n), d * .4)}" fill="${n % 2 ? i : a}" opacity="${Ha(1 - r * r)}"/>` : "";
	}).join(""), m = Array.from({ length: 6 }, (e, n) => {
		let i = (t * (.55 + .1 * n) + u[n % 5].q / 6.28 + n / 6) % 1;
		return `<path d="${Wa((r() - .5) * 70 + 16 * Math.sin(t * 2.6 + n * 1.7) + i * l * 3, -(40 + i * 230) * c, 3.2 * (1 - i) + .6)}" fill="${n % 2 ? o : s}" opacity="${Ha(Math.sin(i * Math.PI))}"/>`;
	}).join(""), h = 140 * (.6 + .4 * c) * (1 + .05 * Ua(t, 9, 1));
	return `<defs><radialGradient id="${f}-glow"><stop offset="0" stop-color="${o}" stop-opacity="0.55"/><stop offset="1" stop-color="${i}" stop-opacity="0"/></radialGradient></defs><ellipse cx="0" cy="${H(-55 * c)}" rx="${H(h)}" ry="${H(h * .85)}" fill="url(#${f}-glow)"/>` + p + `<path d="${d(1.06, 1.12, 1.04, 0)}" fill="${a}"/><path d="${d(1, 1, 1, .4)}" fill="${i}"/><path d="${d(.7, .72, .68, 1.3)}" fill="${o}"/><path d="${d(.42, .48, .4, 2.6)}" fill="${s}"/>` + m;
}
function $a(e, t, n) {
	let r = O(n.seed), i = n.duration ?? 3, a = n.fill ?? "#e4e4ea", o = R(a, "#4c4f66", .24), s = R(a, "#1D2833", .5), c = 2.4, l = .2, u = Math.max(0, i - c * .7), d = [];
	for (let e = 0; e * l <= Math.min(t, u); e++) {
		let n = r(), i = r(), a = r(), o = t - e * l;
		if (o < 0 || o >= c) continue;
		let s = o / c, u = 480 * (s - .3 * s * s) * (.85 + n * .3), f = (i - .5) * (24 + 120 * s) + 90 * s * s + 14 * Math.sin(o * 2.2 + a * 6), p = (20 + 62 * Ba(s)) * (.8 + a * .4) * (1 - .75 * v((s - .65) / .35, 0, 1)), m = v(o / .12, 0, 1) * v((1 - s) / .15, 0, 1);
		d.push({
			x: f,
			y: -u - 14,
			r: p,
			o: m
		});
	}
	return Xa(qa(d, a, o, s, 2.5), `opacity="${Ha(v((1 - e) * i / .25, 0, 1))}"`);
}
function eo(e, t, n) {
	let r = O(n.seed), i = n.fill ?? "#bfe7fb", a = R(i, "#ffffff", .75), o = R(i, "#1d5f99", .7), s = n.color === "#1D2833" ? R(i, "#14324f", .75) : n.color, c = n.tilt ?? .3, l = t / ((n.duration ?? .9) / .9), u = 2900, d = [];
	for (let [e, t] of [[0, 60], [.16, 40]]) {
		let n = v((l - e) / .75, 0, 1);
		if (n <= 0 || n >= 1) continue;
		let r = t + 300 * Ba(n);
		d.push(`<ellipse cx="0" cy="0" rx="${H(r)}" ry="${H(r * c)}" fill="none" stroke="${a}" stroke-width="${H(9 * (1 - n) + 1)}" opacity="${Ha(1 - n)}"/>`);
	}
	let f = 46 + 70 * Ba(v(l / .3, 0, 1)), p = [], m = [], h = [], g = [], _ = [], y = v((l - .3) / .35, 0, 1);
	for (let e = 0; e < 10; e++) {
		let t = e / 10 * Math.PI * 2 + r() * .3, n = 700 + r() * 320, i = n / u, a = Math.max(0, n * l - .5 * u * l * l), o = Math.cos(t) * f, s = Math.sin(t) * f * c, d = (22 + r() * 8) * (1 - .55 * y), v = Math.cos(t) * a * .5, b = Math.sin(t) < 0;
		if (a > 2 && ((b ? p : m).push(Ga(o, s, d, a, v, d * .25)), (b ? h : g).push(Ga(o + v * .08, s, d * .45, a * .6, v * .55, d * .1))), l > i) {
			let [e, a] = Ja(o + v, s - n * i * .5, Math.cos(t) * (140 + r() * 140), -n * .2, u, l - i);
			a < s && _.push(Ya(e, a, 9 + r() * 4, Math.cos(t) * 180, -n * .2 + u * (l - i)));
		}
		let x = 380 + r() * 300, S = t + (r() - .5) * .5, C = 600 + r() * 400, [w, T] = Ja(o, s, Math.cos(S) * x, -C, u, l);
		T < s + 4 && _.push(Ya(w, T, 6 + r() * 4, Math.cos(S) * x, -C + u * l));
	}
	let b = v((l - .26) / .55, 0, 1), x = 230 * Math.sin(b * Math.PI), S = x > 3 ? Ga(0, 0, 20 * (1 - .3 * b), x, 0, 6) + Wa(0, -x - 16 * (1 - b) - 9, 13 * (1 - b * .5)) : "", C = (e) => e ? `<path d="${e}" fill="${i}" stroke="${s}" stroke-width="3" stroke-linejoin="round"/>` : "", w = (e) => e ? `<path d="${e}" fill="${a}"/>` : "", T = v(1 - l / .7, 0, 1);
	if (T > 0 && d.push(`<ellipse cx="0" cy="0" rx="${H(f)}" ry="${H(f * c)}" fill="${o}" stroke="${s}" stroke-width="3" opacity="${Ha(T)}"/>`), d.push(C(p.join("")), w(h.join(""))), d.push(C(S), w(x > 3 ? Ga(0, 0, 8, x * .7, 0, 2) : "")), d.push(C(m.join("")), w(g.join(""))), T > 0 && m.length) {
		let e = f * 1.12, t = f * c * (.5 + 1.1 * T), n = f * c * .15 * T + 2;
		d.push(`<path d="M${H(-e)} 0A${H(e)} ${H(t)} 0 0 0 ${H(e)} 0A${H(e)} ${H(n)} 0 0 1 ${H(-e)} 0Z" fill="${i}" stroke="${s}" stroke-width="3" stroke-linejoin="round"/>`);
	}
	return d.push(C(_.join(""))), Xa(d.join(""), `opacity="${Ha(v((1 - e) / .15, 0, 1))}"`);
}
function to(e, t, n) {
	let r = O(n.seed), i = [], a = n.fill ?? "#ffb21f", o = R(a, "#ff4a1a", .55), s = R(a, "#ffd84a", .5), c = R(a, "#ffffff", .8), l = v((e - .12) / .4, 0, 1), u = R(o, "#b8231a", l), d = R(s, "#ff6a1f", l), f = R(c, "#ffb02e", l), p = Array.from({ length: 9 }, (e, t) => ({
		a: t / 9 * Math.PI * 2 + r() * .5,
		d: .32 + r() * .3,
		r: .42 + r() * .2,
		rise: .7 + r() * .6,
		p: r() * 6.28
	})), m = Ba(v((e - .01) / .22, 0, 1)), h = v((e - .04) / .96, 0, 1);
	if (h > 0) {
		let e = 150 * (.7 + 1.6 * Ba(h)), t = Array.from({ length: 14 }, (t, n) => {
			let r = n / 14 * Math.PI * 2 + .2;
			return {
				x: Math.cos(r) * e,
				y: Math.sin(r) * e * .22 - 10,
				r: (26 + 22 * h) * (.8 + .4 * (n * 7 % 5) / 5) * (1 - .7 * v((h - .55) / .45, 0, 1)),
				o: 1,
				s: Math.sin(r)
			};
		}), n = `opacity="${Ha(v((1 - h) / .25, 0, 1) * v(h / .05, 0, 1))}"`;
		i.push(Xa(qa(t.filter((e) => e.s < 0), "#d9cdb8", "#b9aa92", "#7d6f5c", 2.5), n)), i.push(Xa(qa(t.filter((e) => e.s >= 0), "#d9cdb8", "#b9aa92", "#7d6f5c", 2.5), n));
	}
	let g = v((e - .16) / .84, 0, 1);
	if (g > 0) {
		let e = 150 * Ba(g), n = v(g / .12, 0, 1) * v((1 - g) / .3, 0, 1), r = p.map((n) => ({
			x: Math.cos(n.a) * n.d * 150 * 1.35 + 12 * Math.sin(t * 2 + n.p),
			y: -95 + Math.sin(n.a) * n.d * 150 * 1.1 - e * n.rise,
			r: n.r * 150 * (1 + .55 * g) * (1 - .45 * v((g - .6) / .4, 0, 1)),
			o: 1
		}));
		r.sort((e, t) => e.y - t.y), i.push(Xa(qa(r, "#6d6672", "#4a4450", "#1D2833", 3), n < 1 ? `opacity="${Ha(n)}"` : ""));
	}
	let _ = v((e - .01) / .6, 0, 1);
	if (_ > 0 && _ < 1) {
		let r = m * (1 - .85 * Ba(v((e - .28) / .35, 0, 1)));
		if (e < .22) {
			let r = O(n.seed + Math.floor(t / .05) * 13);
			i.push(`<path d="${Ka(0, -95, 11, 150 * .75 * m, 150 * 1.45 * m, r)}" fill="${u}" opacity="${Ha(1 - e / .22)}"/>`);
		}
		let a = (e, n) => p.map((i) => Wa(Math.cos(i.a) * i.d * 150 * 1.15 * n * r + 6 * no(t, i.p), -95 + Math.sin(i.a) * i.d * 150 * 1.15 * n * r - 30 * _ * i.rise, i.r * 150 * 1.25 * e * r * (1 + .04 * Math.sin(t * 20 + i.p)))).join("");
		i.push(`<path d="${a(1, 1)}" fill="${u}"/>`), i.push(`<path d="${a(.74, .8)}" fill="${d}"/>`), i.push(`<path d="${a(.44, .55)}" fill="${f}"/>`);
	}
	let y = v(e / .22, 0, 1);
	if (y < 1) {
		let e = 150 * (.5 + 2.4 * Va(y));
		i.push(`<ellipse cx="0" cy="-95" rx="${H(e)}" ry="${H(e * .92)}" fill="none" stroke="#ffffff" stroke-width="${H(16 * (1 - y) + 1)}" opacity="${Ha(1 - y)}"/>`);
	}
	let b = Array.from({ length: 14 }, () => ({
		a: r() * Math.PI * 2,
		v: 700 + r() * 700
	}));
	if (t < .45) {
		let e = b.map(({ a: e, v: n }) => {
			let r = 150 * .3 + n * t * (1 - t), i = 30 * (1 - t / .45);
			return `M${H(Math.cos(e) * r)} ${H(-95 + Math.sin(e) * r)}l${H(Math.cos(e) * i)} ${H(Math.sin(e) * i)}`;
		}).join("");
		i.push(`<path d="${e}" stroke="#fff3a0" stroke-width="5" stroke-linecap="round" opacity="${Ha(1 - t / .45)}"/>`);
	}
	let x = Array.from({ length: 10 }, () => ({
		a: -Math.PI / 2 + (r() - .5) * 2.6,
		v: 520 + r() * 520,
		sz: 7 + r() * 8,
		spin: (r() - .5) * 20,
		k: 5 + Math.floor(r() * 3),
		r: Array.from({ length: 8 }, () => .65 + r() * .45)
	})).map((e) => {
		let [n, r] = Ja(Math.cos(e.a) * 150 * .5, -95 + Math.sin(e.a) * 150 * .5, Math.cos(e.a) * e.v, Math.sin(e.a) * e.v, 1500, t);
		if (r > 0 || t < .06) return "";
		let i = e.spin * t;
		return Array.from({ length: e.k }, (t, a) => {
			let o = a / e.k * Math.PI * 2 + i;
			return `${a ? "L" : "M"}${H(n + Math.cos(o) * e.sz * e.r[a])} ${H(r + Math.sin(o) * e.sz * e.r[a])}`;
		}).join("") + "Z";
	}).join("");
	if (x && i.push(`<path d="${x}" fill="#4a4048" stroke="#1D2833" stroke-width="2" stroke-linejoin="round" opacity="${Ha(v((1 - e) / .2, 0, 1))}"/>`), e < .07) {
		let t = e / .07, r = O(n.seed + 7);
		i.push(`<path d="${Ka(0, -95, 14, 150 * (.9 + t * .5), 150 * (1.5 + t * .8), r)}" fill="#fff8d6"/><path d="${Wa(0, -95, 150 * (.85 + .5 * t))}" fill="#ffffff"/>`);
	}
	return i.join("");
}
var no = (e, t) => Ua(e, 9, t);
function ro(e, t, n) {
	let r = O(n.seed), i = n.fill ?? "#43d4ff", a = R(i, "#ffffff", .6), [o, s] = n.to ?? [900, 0], c = Math.max(1, Math.hypot(o, s)), l = Math.atan2(s, o) * 180 / Math.PI, u = v(e / .24, 0, 1), d = v((e - .24) / .07, 0, 1), f = v((e - .84) / .16, 0, 1), p = [], m = (12 + 26 * Ba(u)) * (1 - f) * (1 + .08 * Ua(t, 31, 1));
	if (m > .5) {
		if (u < 1) {
			let e = Array.from({ length: 10 }, (e, n) => {
				let i = (t * 2.8 + n / 10 + r() * .1) % 1, a = n / 10 * Math.PI * 2 + r() * .5 + t, o = m + 150 * (1 - i), s = o + 38 * (1 - i);
				return `M${H(Math.cos(a) * o)} ${H(Math.sin(a) * o)}L${H(Math.cos(a) * s)} ${H(Math.sin(a) * s)}`;
			}).join("");
			p.push(`<path d="${e}" stroke="${a}" stroke-width="4" stroke-linecap="round" opacity="${Ha(.9 * (1 - d))}"/>`);
		}
		p.push(`<path d="${Wa(0, 0, m * 2.1)}" fill="${i}" opacity="0.3"/><path d="${Wa(0, 0, m * 1.2)}" fill="${i}"/><path d="${Wa(0, 0, m * .85)}" fill="${a}"/><path d="${Wa(0, 0, m * .5)}" fill="#ffffff"/>`);
	}
	if (d > 0 && f < 1) {
		let e = 56 * (1 - f * f) * (1 + .06 * Ua(t, 27, 2)), r = c * d, o = (n) => {
			let i = [], a = [];
			for (let o = 0;; o += 28) {
				let s = Math.min(o, r), c = Math.min(1, .55 + s / 120), l = e * n * c / 2 * (1 + .12 * Math.sin(s * .045 - t * 38)), u = e * n * c / 2 * (1 + .12 * Math.sin(s * .045 - t * 38 + 2.2));
				if (i.push(`${H(s)} ${H(-l)}`), a.push(`${H(s)} ${H(u)}`), s >= r) break;
			}
			let o = e * n / 2;
			return `M${i.join("L")}A${H(o)} ${H(o)} 0 0 1 ${a[a.length - 1]}L${a.reverse().join("L")}Z`;
		}, s = (e, n, i, a) => `<path d="M0 ${H(e)}H${H(r)}" stroke="#ffffff" stroke-width="${H(n)}" stroke-linecap="round" stroke-dasharray="${i}" stroke-dashoffset="${H(-t * a)}" opacity="0.85"/>`, u = `<path d="${o(1.9)}" fill="${i}" opacity="0.32"/><path d="${o(1)}" fill="${i}"/><path d="${o(.64)}" fill="${a}"/><path d="${o(.3)}" fill="#ffffff"/>` + s(-e * .26, 4, "60 90", 1600) + s(e * .24, 3, "40 120", 2100), m = "";
		if (d >= 1) {
			let r = O(n.seed + Math.floor(t / .06) * 17);
			m = `<path d="${Ka(c, 0, 9, e * .9, e * 2.6, r)}" fill="${a}" opacity="0.9"/><path d="${Ka(c, 0, 7, e * .5, e * 1.3, r)}" fill="#ffffff"/>`;
		} else m = `<path d="${Wa(r, 0, e * .75)}" fill="#ffffff"/>`;
		p.push(`<g transform="rotate(${H(l)})">${u}${m}</g>`);
	}
	return p.join("");
}
var io = (e, t) => t >= 1 ? "" : ` stroke-dasharray="${H(e * t)} ${H(e + 1)}"`;
function ao(e, t, n) {
	let r = O(n.seed), i = n.fill ?? "#7ff0ff", a = R(i, "#ffffff", .65), o = n.tilt ?? .32, s = Ba(v(e / .22, 0, 1)), c = v((1 - e) / .15, 0, 1), l = .85 + .15 * Math.sin(t * 5), u = t * 24, d = -t * 36, f = (e) => 2 * Math.PI * e, p = Array.from({ length: 7 }, (e, t) => {
		let n = t * 3 / 7 * Math.PI * 2 - Math.PI / 2;
		return `${t ? "L" : "M"}${H(Math.cos(n) * 260 * .86)} ${H(Math.sin(n) * 260 * .86)}`;
	}).join("") + "Z", m = 14 * 260 * .86 * Math.sin(3 * Math.PI / 7), h = Array.from({ length: 30 }, (e, t) => {
		let n = Math.floor(r() * 4);
		if (t / 30 > s) return "";
		let i = t / 30 * Math.PI * 2, a = Math.cos(i), o = Math.sin(i), c = 260 * .955, l = a * c, u = o * c;
		switch (n) {
			case 0: return `M${H(a * 260 * .925)} ${H(o * 260 * .925)}L${H(a * 260 * .985)} ${H(o * 260 * .985)}`;
			case 1: return Wa(l, u, 3.2);
			case 2: return `M${H(l - o * 4)} ${H(u + a * 4)}L${H(l + o * 4)} ${H(u - a * 4)}L${H(l + a * 4)} ${H(u + o * 4)}Z`;
			default: return `M${H(l - o * 4 - a * 2)} ${H(u + a * 4 - o * 2)}L${H(l + o * 4 - a * 2)} ${H(u - a * 4 - o * 2)}M${H(l - o * 4 + a * 2)} ${H(u + a * 4 + o * 2)}L${H(l + o * 4 + a * 2)} ${H(u - a * 4 + o * 2)}`;
		}
	}).join(""), g = Array.from({ length: 24 }, (e, t) => {
		let n = t / 24 * Math.PI * 2, r = 260 * (t % 3 ? .56 : .62);
		return `M${H(Math.cos(n) * 130)} ${H(Math.sin(n) * 130)}L${H(Math.cos(n) * r)} ${H(Math.sin(n) * r)}`;
	}).join(""), _ = `<path d="${Wa(0, 0, 260)}"${io(f(260), s)}/><path d="${Wa(0, 0, 260 * .9)}"${io(f(260 * .9), s)}/><g transform="rotate(${H(u)})"><path d="${h}"/></g><g transform="rotate(${H(d)})"><path d="${p}"${io(m, v((e - .05) / .22, 0, 1))}/></g><path d="${Wa(0, 0, 260 * .5)}"${io(f(260 * .5), s)}/><g transform="rotate(${H(u * 1.5)})"><path d="${g}"/></g><path d="${Wa(0, 0, 260 * .18)}"${io(f(260 * .18), s)}/>`, y = `mc${n.seed}`, b = Array.from({ length: 9 }, (e, n) => {
		let i = (t * .5 + r()) % 1, a = (r() - .5) * 260 * 1.6, s = (r() - .5) * 260 * .5 * o - i * 260 * 1.5, c = 5 * (1 - i);
		return `M${H(a)} ${H(s - c * 1.6)}L${H(a + c)} ${H(s)}L${H(a)} ${H(s + c * 1.6)}L${H(a - c)} ${H(s)}Z`;
	}).join(""), x = Array.from({ length: 9 }, (e, n) => {
		let i = (n / 8 - .5) * 260 * 1.7 + (r() - .5) * 260 * .1, a = 260 * (.06 + r() * .12) * (1 - Math.abs(n / 8 - .5)), c = 260 * (.9 + r() * .9) * s, l = s * (.35 + .65 * Math.max(0, Math.sin(t * (1.5 + r()) + r() * 6)));
		return c > 1 && l > .02 ? `<path d="M${H(i - a)} ${H(Math.sqrt(Math.max(0, 1 - (i / 260) ** 2)) * 260 * o)}V${H(-c)}H${H(i + a)}V${H(Math.sqrt(Math.max(0, 1 - (i / 260) ** 2)) * 260 * o)}Z" fill="url(#${y}-pillar)" opacity="${Ha(l)}"/>` : "";
	}).join("");
	return Xa(`<defs><linearGradient id="${y}-pillar" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${i}" stop-opacity="0.6"/><stop offset="1" stop-color="${i}" stop-opacity="0"/></linearGradient></defs>` + x + `<g transform="scale(1 ${Math.max(.01, Math.round(o * 1e3) / 1e3)})" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${Wa(0, 0, 260)}" fill="${i}" stroke="none" opacity="${Ha(.16 * s * l)}"/><g stroke="${i}" stroke-width="10" opacity="${Ha(.35 * l)}">${_}</g><g stroke="${a}" stroke-width="3.5">${_}</g></g><path d="${b}" fill="${a}" opacity="${Ha(s)}"/>`, `opacity="${Ha(c * v(e / .04, 0, 1))}"`);
}
function oo(e, t, n) {
	let r = n.fill ?? "#9fe2ff", i = n.tilt ?? 1, a = 30 + 300 * Va(e), o = 24 * (1 - e) + 2, s = Math.sqrt(1 - e), c = 30 + 300 * Va(v(e - .08, 0, 1)), l = Array.from({ length: 16 }, (t, n) => {
		let r = n / 16 * Math.PI * 2 + .2, o = Math.cos(r), s = Math.sin(r) * i, c = 46 * (1 - e);
		return `M${H(o * (a + 6))} ${H(s * (a + 6))}L${H(o * (a + 6 + c))} ${H(s * (a + 6 + c))}`;
	}).join("");
	return `<ellipse cx="0" cy="0" rx="${H(a)}" ry="${H(a * i)}" fill="${r}" opacity="${Ha(.12 * (1 - e) * (1 - e))}"/><ellipse cx="0" cy="0" rx="${H(c)}" ry="${H(c * i)}" fill="none" stroke="${r}" stroke-width="${H(o * .7)}" opacity="${Ha(.7 * s)}"/><g opacity="${Ha(s)}"><ellipse cx="0" cy="0" rx="${H(a)}" ry="${H(a * i)}" fill="none" stroke="${n.color}" stroke-width="${H(o + 5)}"/><ellipse cx="0" cy="0" rx="${H(a)}" ry="${H(a * i)}" fill="none" stroke="#ffffff" stroke-width="${H(o)}"/><path d="${l}" stroke="${n.color}" stroke-width="${H(3 + 3 * (1 - e))}" stroke-linecap="round"/></g>`;
}
function so(e, t, n, r, i) {
	let a = [e, t];
	for (let e = 0; e < n; e++) {
		let e = [a[0]];
		for (let t = 1; t < a.length; t++) {
			let [n, o] = a[t - 1], [s, c] = a[t], l = s - n, u = c - o, d = (i() - .5) * 2 * r;
			e.push([(n + s) / 2 - u * d, (o + c) / 2 + l * d], a[t]);
		}
		a = e;
	}
	return a;
}
var co = (e) => e.map(([e, t], n) => `${n ? "L" : "M"}${H(e)} ${H(t)}`).join("");
function lo(e, t, n) {
	let r = n.fill ?? "#8fd3ff", [i, a] = n.to ?? [0, -1400], o = Math.floor(t / .06), s = [
		1,
		1,
		.2,
		1,
		.9,
		.35,
		1,
		.7
	][o % 8] * v((1 - e) / .3, 0, 1);
	if (s <= .01) return "";
	let c = O(n.seed + o * 101), l = so([i, a], [0, 0], 5, .24, c), u = [];
	for (let e = 0; e < 3; e++) {
		let [e, t] = l[6 + Math.floor(c() * (l.length - 12))], n = Math.hypot(i, a) * (.18 + c() * .14), r = Math.atan2(-a, -i) + (c() < .5 ? -1 : 1) * (.5 + c() * .5);
		u.push(co(so([e, t], [e + Math.cos(r) * n, t + Math.sin(r) * n], 3, .25, c)));
	}
	let d = co(l), f = u.join(""), p = (e, t) => `<path d="${e}" stroke="${r}" stroke-width="${H(t * 2.6)}" opacity="0.35"/><path d="${e}" stroke="${r}" stroke-width="${H(t)}"/><path d="${e}" stroke="#ffffff" stroke-width="${H(t * .42)}"/>`, m = O(n.seed + o * 7);
	return Xa(`<ellipse cx="0" cy="4" rx="130" ry="30" fill="${r}" opacity="0.45"/><g fill="none" stroke-linejoin="miter" stroke-linecap="round">${p(f, 8)}${p(d, 17)}</g><path d="${Ka(0, 0, 8, 18, 56, m)}" fill="#ffffff"/>`, `opacity="${Ha(s)}"`);
}
function uo(e, t, n, r) {
	switch (e) {
		case "fire": return Qa(t, n, r);
		case "smoke": return $a(t, n, r);
		case "splash": return eo(t, n, r);
		case "explosion": return to(t, n, r);
		case "beam": return ro(t, n, r);
		case "magicCircle": return ao(t, n, r);
		case "shockwave": return oo(t, n, r);
		case "lightning": return lo(t, n, r);
	}
}
//#endregion
//#region ../../../../../../private/tmp/pencil-animestudio-source/packages/core/src/fx.ts
var fo = [
	"surprise",
	"exclaim",
	"question",
	"sweat",
	"sparkle",
	"dust",
	"hearts",
	"zzz",
	"anger",
	"impact",
	"gloom",
	"notes",
	"stars",
	"lightbulb",
	"birds",
	"focusLines",
	"speedLines",
	"impactFrame",
	"burst",
	"aura",
	"ghost",
	"caption",
	"speech",
	...Fa
], po = [
	"focusLines",
	"speedLines",
	"impactFrame",
	"caption"
], mo = ["aura"], ho = [
	"behind",
	"replace",
	"over"
], go = ["speedLines", "focusLines"], _o = {
	burst: "body",
	aura: "origin",
	...La
}, vo = .6, yo = [
	"title",
	"impact",
	"ko",
	"place"
], bo = [
	"say",
	"think",
	"shout"
], xo = [
	"question",
	"exclaim",
	"zzz",
	"notes",
	"speech"
], So = {
	surprise: .7,
	exclaim: .9,
	question: 1.2,
	sweat: 1.4,
	sparkle: 1.2,
	dust: .6,
	hearts: 1.6,
	zzz: 2.4,
	anger: 1,
	impact: .35,
	gloom: 1.8,
	notes: 2,
	stars: 1.6,
	lightbulb: 1.2,
	birds: 3.2,
	focusLines: 1.2,
	speedLines: .8,
	impactFrame: .14,
	burst: .35,
	aura: 3,
	ghost: 4,
	caption: 2,
	speech: 2,
	...Ia
}, Co = s("backOut"), wo = s("easeOut"), To = s("sineInOut");
function Eo(e, t = .18, n = .3) {
	return {
		pop: Co(v(e / t, 0, 1)),
		alpha: v((1 - e) / n, 0, 1)
	};
}
var Do = (e, t, n, r, i, a) => `<line x1="${j(e)}" y1="${j(t)}" x2="${j(n)}" y2="${j(r)}" stroke="${i}" stroke-width="${j(a)}" stroke-linecap="round"/>`, Oo = (e, t) => `<g ${t}>${e}</g>`, ko = (e) => `<rect x="${j(e.box[0])}" y="${j(e.box[1])}" width="${j(e.box[2])}" height="${j(e.box[3])}" fill="${e.color}"/>`, Ao = (e, t, n, r, i) => `<path d="M${j(e)} ${j(t - n)} Q${j(e + n * .18)} ${j(t - n * .18)} ${j(e + n)} ${j(t)} Q${j(e + n * .18)} ${j(t + n * .18)} ${j(e)} ${j(t + n)} Q${j(e - n * .18)} ${j(t + n * .18)} ${j(e - n)} ${j(t)} Q${j(e - n * .18)} ${j(t - n * .18)} ${j(e)} ${j(t - n)} Z" fill="${r}" stroke="${i}" stroke-width="2.5" stroke-linejoin="round"/>`, jo = (e, t, n) => `<path d="M0 ${j(e * .35)} C${j(-e)} ${j(-e * .35)} ${j(-e * .45)} ${j(-e * 1.05)} 0 ${j(-e * .45)} C${j(e * .45)} ${j(-e * 1.05)} ${j(e)} ${j(-e * .35)} 0 ${j(e * .35)} Z" fill="${t}" stroke="${n}" stroke-width="3" stroke-linejoin="round"/>`, Mo = (e, t, n) => Math.sin(e * t + n) * .6 + Math.sin(e * t * 1.73 + n * 2.1) * .4;
function No(e, t, n, r, i) {
	let a = e + i, o = t - r, s = e - i * .25, c = t + n * 1.3;
	return `M${j(e - n)} ${j(t)} C${j(e - n)} ${j(t - r * .38)} ${j(e - n * .5 + i * .55)} ${j(t - r * .72)} ${j(a)} ${j(o)} C${j(e + n * .5 + i * .55)} ${j(t - r * .72)} ${j(e + n)} ${j(t - r * .38)} ${j(e + n)} ${j(t)} C${j(e + n)} ${j(t + n * .55)} ${j(s + n * .3)} ${j(c - n * .1)} ${j(s)} ${j(c)} C${j(s - n * .3)} ${j(c - n * .1)} ${j(e - n)} ${j(t + n * .55)} ${j(e - n)} ${j(t)} Z`;
}
var Po = [
	[
		-58,
		-60,
		44,
		250,
		-34
	],
	[
		58,
		-60,
		44,
		250,
		34
	],
	[
		0,
		-80,
		64,
		470,
		0
	],
	[
		-112,
		-170,
		50,
		250,
		-48
	],
	[
		112,
		-170,
		50,
		250,
		48
	],
	[
		-52,
		-190,
		58,
		300,
		-18
	],
	[
		52,
		-190,
		58,
		300,
		18
	],
	[
		-100,
		-330,
		44,
		210,
		-38
	],
	[
		100,
		-330,
		44,
		210,
		38
	],
	[
		-40,
		-380,
		52,
		280,
		-14
	],
	[
		40,
		-380,
		52,
		280,
		14
	],
	[
		0,
		-430,
		56,
		270,
		0
	]
];
function Fo(e, t, n) {
	let r = O(n.seed), i = n.fill ?? "#ff3b4e", a = n.fill ? R(n.fill, "#ffffff", .45) : "#ffb347", o = n.fill ? R(n.fill, "#ffffff", .85) : "#fff3c8", s = .35 + .65 * wo(v(e / .12, 0, 1)) * (.6 + .4 * v((1 - e) / .1, 0, 1)), c = v(e / .08, 0, 1) * v((1 - e) / .1, 0, 1), l = Po.map(() => ({
		p: r() * Math.PI * 2,
		q: r() * Math.PI * 2,
		fh: 5 + r() * 3,
		fl: 4 + r() * 3,
		h: .9 + r() * .2
	})), u = (e, n) => Po.map(([r, i, a, o, c], u) => {
		let d = l[u], f = o * d.h * s * (1 + .13 * Mo(t, d.fh, d.p + n)), p = c * (.7 + .3 * s) + 16 * Mo(t, d.fl, d.q + n), m = a * (1 + .06 * Mo(t, d.fh * .8, d.q + n * 2));
		return No(r * e, -250 + (i + 250) * e, m * e, f * e, p * e);
	}).join(" "), d = `aura${n.seed}`, f = Array.from({ length: 5 }, (e, n) => {
		let a = (t * (.8 + r() * .4) + r()) % 1, o = (r() - .5) * 180, c = o + 14 * Math.sin(t * 4 + n * 1.9) + o * a * .3, l = (-430 - a * 330) * (.4 + .6 * s), u = 34 * (1 - a);
		return `<path d="${No(c, l, u * .55, u * 1.9, 6 * Math.sin(t * 6 + n))}" fill="${i}" opacity="${j(Math.sin(a * Math.PI))}"/>`;
	}).join(""), p = u(1, 0);
	return Oo(`<defs><filter id="${d}-soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="18"/></filter><filter id="${d}-blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5"/></filter><radialGradient id="${d}-glow" cx="0.5" cy="0.55" r="0.5"><stop offset="0" stop-color="#ffffff" stop-opacity="0.9"/><stop offset="0.45" stop-color="${o}" stop-opacity="0.55"/><stop offset="1" stop-color="${o}" stop-opacity="0"/></radialGradient></defs><path d="${p}" fill="${i}" opacity="0.55" filter="url(#${d}-soft)" transform="translate(0 -250) scale(1.08) translate(0 250)"/>` + f + `<path d="${p}" fill="${i}"/><path d="${u(.76, 1.3)}" fill="${a}"/><path d="${u(.5, 2.6)}" fill="${o}" filter="url(#${d}-blur)"/><ellipse cx="0" cy="-260" rx="${j(150 * (.9 + .1 * s))}" ry="${j(260 * s)}" fill="url(#${d}-glow)" opacity="${j(.75 + .15 * Mo(t, 9, r() * 6))}"/>`, `opacity="${j(c)}"`);
}
function Io(e, t = !1) {
	let n = 0;
	for (let t of e) t === " " ? n += .3 : "MWmw@%".includes(t) ? n += .88 : "iljI.,:;!'|".includes(t) ? n += .3 : "ftr()-\"".includes(t) ? n += .4 : t >= "A" && t <= "Z" ? n += .72 : t >= "0" && t <= "9" ? n += .6 : n += .58;
	return n * (t ? 1.06 : 1);
}
function Lo(e, t) {
	let n = [], r = "";
	for (let i of e) r && r.length + 1 + i.length > t ? (n.push(r), r = i) : r = r ? `${r} ${i}` : i;
	return n.push(r), n;
}
function Ro(e, t = 20) {
	return e.split("\n").flatMap((e) => {
		let n = e.split(/\s+/).filter(Boolean), r = Lo(n, t).length;
		for (let i = Math.ceil(e.trim().length / r); i < t; i++) {
			let e = Lo(n, i);
			if (e.length <= r) return e;
		}
		return Lo(n, t);
	});
}
function zo(e, t) {
	let n = t.color, r = t.fill ?? "#ffffff", i = t.variant ?? "say", a = (t.dir ?? 1) < 0 ? -1 : 1, o = Ro(t.text ?? "", i === "shout" ? 16 : 20), s = i === "shout" ? 40 : 34, c = s * 1.18, l = Math.max(.6, ...o.map((e) => Io(e, i === "shout"))) * s, u = i === "say" ? 30 : 44, d = i === "say" ? 20 : 32, f = l + u * 2, p = o.length * c + d * 2, m = [a * 26, -70], h = i === "think" ? 70 : 46, g = a * (f / 2 - 54), _ = m[1] - h - p / 2, y = t.duration ?? 2, b = Co(v(e / .2, 0, 1)), x = v((y - e) / .25, 0, 1) * v(e / .06, 0, 1), S = (e) => e.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"), C = `<text x="${j(g)}" y="${j(_ - o.length * c / 2 + s * .86)}" text-anchor="middle" font-family="'Avenir Next', 'Helvetica Neue', Arial, sans-serif" font-weight="${i === "shout" ? 900 : 700}" font-size="${s}" fill="${n}">` + o.map((e, t) => `<tspan x="${j(g)}"${t ? ` dy="${j(c)}"` : ""}>${S(e)}</tspan>`).join("") + "</text>", w = `stroke="${n}" stroke-width="4" stroke-linejoin="round"`, T;
	if (i === "think") {
		let e = f / 2, t = p / 2, i = Math.max(8, Math.round((e + t) / 26)), o = Array.from({ length: i }, (n, r) => {
			let a = r / i * Math.PI * 2;
			return `<circle cx="${j(g + Math.cos(a) * e * .92)}" cy="${j(_ + Math.sin(a) * t * .88)}" r="${j(26 + r % 2 * 8)}"/>`;
		}).join(""), s = `<ellipse cx="${j(g)}" cy="${j(_)}" rx="${j(e)}" ry="${j(t)}"/>${o}`;
		T = [
			.15,
			.45,
			.78
		].map((e, t) => `<circle cx="${j(m[0] + a * 14 * e)}" cy="${j(m[1] - (h + 6) * e)}" r="${j(7 + t * 5)}" fill="${r}" ${w}/>`).join("") + `<g fill="${n}" stroke="${n}" stroke-width="8">${s}</g><g fill="${r}">${s}</g>`;
	} else if (i === "shout") {
		let e = p / 2 + 16, n = Math.min(.95, o.length * c / 2 / e), i = Math.max(f / 2 + 18, (l / 2 + 14) / (.86 * Math.sqrt(1 - n * n))), s = Math.max(14, Math.round((i + e) / 18)), u = O(t.seed), d = Array.from({ length: s * 2 }, (t, n) => {
			let r = n / (s * 2) * Math.PI * 2, a = n % 2 ? .86 : 1.06 + u() * .12;
			return `${j(g + Math.cos(r) * i * a)} ${j(_ + Math.sin(r) * e * a)}`;
		}), v = _ + e * .7;
		T = `<path d="${`M${j(m[0] - a * 4)} ${j(v)} L${j(m[0] + a * 22)} ${j(m[1] - h * .5)} L${j(m[0] - a * 4)} ${j(m[1] - h * .4)} L${j(m[0])} ${j(m[1])} L${j(m[0] + a * 30)} ${j(m[1] - h * .62)} L${j(m[0] + a * 14)} ${j(m[1] - h * .72)} L${j(m[0] + a * 48)} ${j(v)} Z`}" fill="${r}" ${w}/><path d="M${d.join(" L")} Z" fill="${r}" ${w}/>`;
	} else {
		let e = Math.min(p / 2, 34), t = g - f / 2, n = _ - p / 2, i = m[0] + a * 30, o = n + p - 2;
		T = `<path d="${`M${j(i - a * 18)} ${j(o)} Q${j(m[0] + a * 6)} ${j(m[1] - h * .45)} ${j(m[0])} ${j(m[1])} Q${j(m[0] + a * 22)} ${j(m[1] - h * .55)} ${j(i + a * 18)} ${j(o)} Z`}" fill="${r}" ${w}/><rect x="${j(t)}" y="${j(n)}" width="${j(f)}" height="${j(p)}" rx="${j(e)}" fill="${r}" ${w}/><path d="M${j(i - a * 15)} ${j(o - 3)} L${j(i + a * 15)} ${j(o - 3)} L${j(i + a * 15)} ${j(o + 3.5)} L${j(i - a * 15)} ${j(o + 3.5)} Z" fill="${r}"/>`;
	}
	let E = i === "shout" ? Math.sin(e * 61) * 2.5 : 0;
	return Oo(T + C, `transform="translate(${j(m[0] + E)} ${j(m[1])}) scale(${j(b)}) translate(${j(-m[0])} ${j(-m[1])})" opacity="${j(x)}"`);
}
function Bo(e, t, n, r) {
	if (za(e)) return uo(e, t, n, r);
	let i = r.color, a = O(r.seed), { pop: o, alpha: s } = Eo(t);
	switch (e) {
		case "surprise": {
			let e = wo(v(t / .35, 0, 1));
			return Oo([
				-42,
				-16,
				12,
				38
			].map((t, n) => {
				let r = (t - 90) * Math.PI / 180, a = 26 + e * 14 + n * 2, s = a + 18 * o;
				return Do(Math.cos(r) * a, Math.sin(r) * a - 20, Math.cos(r) * s, Math.sin(r) * s - 20, i, 5);
			}).join(""), `opacity="${j(s)}"`);
		}
		case "exclaim": {
			let e = o, a = Math.sin(n * 28) * 6 * (1 - v(t / .4, 0, 1));
			return Oo(`<path d="M-7 -96 L7 -96 L4 -44 L-4 -44 Z" fill="${r.fill ?? "#E4473B"}" stroke="${i}" stroke-width="3.5" stroke-linejoin="round"/><circle cx="0" cy="-26" r="7" fill="${r.fill ?? "#E4473B"}" stroke="${i}" stroke-width="3.5"/>`, `transform="translate(0 -30) rotate(${j(a)}) scale(${j(e)})" opacity="${j(s)}"`);
		}
		case "question": {
			let e = Math.sin(n * 5) * 4, t = Math.sin(n * 3.4) * 8;
			return Oo(`<path d="M-14 -88 C-14 -110 16 -112 18 -92 C20 -76 2 -72 2 -56" fill="none" stroke="${i}" stroke-width="8" stroke-linecap="round"/><circle cx="2" cy="-38" r="5.5" fill="${i}"/>`, `transform="translate(0 ${j(-30 + e)}) rotate(${j(t)}) scale(${j(o)})" opacity="${j(s)}"`);
		}
		case "sweat": {
			let e = To(v((t - .15) / .7, 0, 1)) * 34;
			return Oo(`<path d="M0 -18 C8 -6 12 2 12 8 C12 16 6 20 0 20 C-6 20 -12 16 -12 8 C-12 2 -8 -6 0 -18 Z" fill="${r.fill ?? "#9FD3F5"}" stroke="${i}" stroke-width="3" stroke-linejoin="round"/><path d="M-5 6 C-5 2 -3 -1 -1 -4" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"/>`, `transform="translate(-34 ${j(-40 + e)}) scale(${j(o * .9)})" opacity="${j(s)}"`);
		}
		case "sparkle": {
			let e = r.fill ?? "#FFE27A";
			return Oo(Array.from({ length: 4 }, (n, r) => {
				let s = (a() - .5) * 120, c = -40 - a() * 90, l = a();
				return Ao(s, c, 9 + 9 * Math.max(0, Math.sin((t * 2.2 + l) * Math.PI)) * o, e, i);
			}).join(""), `opacity="${j(s)}"`);
		}
		case "dust": {
			let e = wo(t);
			return Oo([-1, 1].flatMap((t) => [
				0,
				1,
				2
			].map((n) => {
				let a = t * (14 + e * (30 + n * 18)), o = -6 - n * 5 - e * 6, s = (7 + n * 2) * (.6 + e * .8);
				return `<circle cx="${j(a)}" cy="${j(o)}" r="${j(s)}" fill="${r.fill ?? "#F1E6D2"}" stroke="${i}" stroke-width="2.5"/>`;
			})).join(""), `opacity="${j(v((1 - t) / .5, 0, 1))}"`);
		}
		case "hearts": {
			let e = r.fill ?? "#F06292";
			return Array.from({ length: 3 }, (r, a) => {
				let o = a * .18, s = v((t - o) / (1 - o), 0, 1);
				if (s <= 0) return "";
				let c = (a - 1) * 28 + Math.sin(n * 4 + a) * 6, l = -50 - s * 70;
				return Oo(jo(10 * Co(v(s / .25, 0, 1)), e, i), `transform="translate(${j(c)} ${j(l)})" opacity="${j(v((1 - s) / .35, 0, 1))}"`);
			}).join("");
		}
		case "zzz": return [
			0,
			1,
			2
		].map((e) => {
			let n = (t * 1.6 + e / 3) % 1, r = 20 + n * 40 + e * 4, a = -60 - n * 70, o = 10 + e * 4;
			return Oo(`<path d="M0 0 H${o} L0 ${o} H${o}" fill="none" stroke="${i}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>`, `transform="translate(${j(r)} ${j(a)})" opacity="${j(Math.sin(n * Math.PI) * s)}"`);
		}).join("");
		case "anger": {
			let e = 1 + Math.sin(n * 18) * .12, t = r.fill ?? "#E53935";
			return Oo([
				0,
				90,
				180,
				270
			].map((e) => `<path d="M4 -4 Q12 -6 16 -16" transform="rotate(${e})" fill="none" stroke="${t}" stroke-width="6" stroke-linecap="round"/>`).join(""), `transform="translate(38 -70) scale(${j(o * e)})" opacity="${j(s)}"`);
		}
		case "impact": {
			let e = wo(t);
			return Oo(Array.from({ length: 10 }, (t, n) => {
				let r = n / 10 * Math.PI * 2 + a() * .2, o = 18 + e * 30, s = o + 26 * (1 - e * .6);
				return Do(Math.cos(r) * o, Math.sin(r) * o, Math.cos(r) * s, Math.sin(r) * s, i, 5);
			}).join(""), `opacity="${j(v((1 - t) / .6, 0, 1))}"`);
		}
		case "notes": {
			let e = [
				r.fill ?? "#F06292",
				"#4FC3F7",
				"#FFB300",
				"#7C4DFF"
			];
			return Array.from({ length: 4 }, (r, a) => {
				let c = (t * 1.3 + a / 4) % 1, l = (a - 1.5) * 26 + Math.sin(n * 3 + a * 1.7) * 10, u = -50 - c * 90, d = .8 + a % 2 * .25, f = `<ellipse cx="0" cy="0" rx="8" ry="6" transform="rotate(-20)" fill="${e[a]}" stroke="${i}" stroke-width="2.5"/>`, p = `<path d="M7 -2 V-30 ${a % 2 ? "Q16 -24 18 -14" : "L22 -34 V-8"}" fill="none" stroke="${i}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
				return Oo(f + (a % 2 ? "" : `<ellipse cx="15" cy="-6" rx="8" ry="6" transform="rotate(-20 15 -6)" fill="${e[a]}" stroke="${i}" stroke-width="2.5"/>`) + p, `transform="translate(${j(l)} ${j(u)}) scale(${j(d * o)})" opacity="${j(Math.sin(c * Math.PI) * s)}"`);
			}).join("");
		}
		case "stars": {
			let e = r.fill ?? "#FFE27A";
			return Oo([
				0,
				1,
				2
			].map((t) => {
				let r = n * 4 + t * Math.PI * 2 / 3, a = Math.cos(r) * 34, o = -70 + Math.sin(r) * 9;
				return `<path d="M${Array.from({ length: 10 }, (e, t) => {
					let n = t % 2 ? 4.5 : 11, r = t * Math.PI / 5 - Math.PI / 2;
					return `${j(a + Math.cos(r) * n)} ${j(o + Math.sin(r) * n)}`;
				}).join(" L")} Z" fill="${e}" stroke="${i}" stroke-width="2.5" stroke-linejoin="round" opacity="${j(.6 + .4 * Math.sin(r))}"/>`;
			}).join(""), `transform="scale(${j(o)})" opacity="${j(s)}"`);
		}
		case "lightbulb": {
			let e = .5 + .5 * Math.sin(n * 10), t = r.fill ?? "#FFE14D", a = [
				-60,
				-30,
				0,
				30,
				60
			].map((t) => {
				let n = (t - 90) * Math.PI / 180;
				return Do(Math.cos(n) * 30, Math.sin(n) * 30 - 26, Math.cos(n) * (40 + e * 6), Math.sin(n) * (40 + e * 6) - 26, i, 4);
			}).join("");
			return Oo(`<circle cx="0" cy="-26" r="${j(30 + e * 4)}" fill="${t}" opacity="0.35"/><path d="M-18 -30 C-18 -54 18 -54 18 -30 C18 -18 8 -14 8 -4 H-8 C-8 -14 -18 -18 -18 -30 Z" fill="${t}" stroke="${i}" stroke-width="3.5" stroke-linejoin="round"/><rect x="-9" y="-4" width="18" height="12" rx="3" fill="#B8B8C0" stroke="${i}" stroke-width="3"/>` + a, `transform="translate(0 -40) scale(${j(o)})" opacity="${j(s)}"`);
		}
		case "birds": {
			let e = r.fill ?? "#ff8a3d";
			return Array.from({ length: 3 }, (r, a) => {
				let o = a * .12, s = v((t - o) / (1 - o), 0, 1);
				if (s <= 0 || s >= 1) return "";
				let c = -320 + s * 640 + (a - 1) * 40, l = -40 * a + Math.sin(s * Math.PI * 2 + a) * 18;
				return Oo(`<ellipse cx="0" cy="0" rx="13" ry="9" fill="${e}" stroke="${i}" stroke-width="2.5"/><circle cx="10" cy="-6" r="7" fill="${e}" stroke="${i}" stroke-width="2.5"/><circle cx="12.5" cy="-7.5" r="1.8" fill="${i}"/><path d="M16 -7 L23 -5 L16 -3 Z" fill="#ffd23f" stroke="${i}" stroke-width="1.8" stroke-linejoin="round"/><path d="${Math.sin(n * 22 + a * 2) > 0 ? "M-2 -2 C4 -16 16 -18 20 -10 C12 -8 6 -4 -2 -2 Z" : "M-2 0 C4 12 14 14 18 8 C10 6 6 2 -2 0 Z"}" fill="${e}" stroke="${i}" stroke-width="2.2" stroke-linejoin="round"/>`, `transform="translate(${j(c)} ${j(l - 120)}) scale(${j(1 - a * .12)})" opacity="${j(v(Math.min(s, 1 - s) / .08, 0, 1))}"`);
			}).join("");
		}
		case "focusLines": {
			let e = Math.floor(n / .066), a = O(r.seed + e * 7919), o = Math.hypot(r.width ?? 1920, r.height ?? 1080) * .6, s = Math.min(r.width ?? 1920, r.height ?? 1080) * .36, c = Array.from({ length: 64 }, (e, t) => {
				let n = t / 64 * Math.PI * 2 + a() * .07, r = s + a() * s * .45, c = (3 + a() * 10) * 6, [l, u] = [Math.cos(n), Math.sin(n)];
				return `<path d="M${j(l * r)} ${j(u * r)} L${j(l * o - u * c)} ${j(u * o + l * c)} L${j(l * o + u * c)} ${j(u * o - l * c)} Z" fill="${i}"/>`;
			}).join(""), l = v(t / .06, 0, 1) * v((1 - t) / .15, 0, 1);
			return r.backdrop ? Oo(ko(r.backdrop) + c, `opacity="${j(l)}"`) : Oo(c, `opacity="${j(l * .7)}"`);
		}
		case "speedLines": {
			let e = Math.floor(n / .05), i = O(r.seed + e * 104729), a = r.width ?? 1920, o = r.height ?? 1080, s = Array.from({ length: 36 }, () => {
				let e = (i() - .5) * o, t = (i() - .7) * a, n = a * (.15 + i() * .4);
				return `<path d="M${j(t)} ${j(e)} h${j(n)}" stroke="${r.fill ?? "#ffffff"}" stroke-width="${j(2 + i() * 7)}" stroke-linecap="round"/>`;
			}).join(""), c = v(t / .08, 0, 1) * v((1 - t) / .2, 0, 1), l = Oo(s, `transform="rotate(${j(r.angle ?? 0)})"`);
			return r.backdrop ? Oo(ko(r.backdrop) + l, `opacity="${j(c)}"`) : Oo(l, `opacity="${j(c * .85)}"`);
		}
		case "impactFrame": {
			let e = r.width ?? 1920, n = r.height ?? 1080;
			return `<rect x="${j(-e / 2)}" y="${j(-n / 2)}" width="${e}" height="${n}" fill="${t < .5 ? r.fill ?? "#ffffff" : i}"/>`;
		}
		case "burst": {
			let e = Math.floor(n / .05), a = O(r.seed + e * 31), o = .6 + wo(v(t / .4, 0, 1)) * .6, s = Array.from({ length: 22 }, (e, t) => {
				let n = t / 22 * Math.PI * 2, r = t % 2 ? 26 + a() * 12 : 62 + a() * 50;
				return [Math.cos(n) * r, Math.sin(n) * r];
			}), c = (e) => `M${s.map(([t, n]) => `${j(t * e)} ${j(n * e)}`).join(" L")} Z`;
			return Oo(`<path d="${c(1)}" fill="${r.fill ?? "#ffe14a"}" stroke="${i}" stroke-width="4" stroke-linejoin="round"/><path d="${c(.55)}" fill="#ff3b4e" opacity="0.75"/><circle r="23" fill="#ffffff"/>`, `transform="scale(${j(o)})" opacity="${j(v((1 - t) / .3, 0, 1))}"`);
		}
		case "aura": return Fo(t, n, r);
		case "speech": return zo(n, r);
		case "ghost": {
			let e = To(v(t, 0, 1)) * 480, a = Math.sin(n * 5) * 10;
			return Oo(`<path d="M-50 40 C-60 -40 -40 -110 0 -110 C40 -110 60 -40 50 40 L34 22 L18 44 L0 22 L-18 44 L-34 22 Z" fill="#f4f7ff" fill-opacity="0.92" stroke="${i}" stroke-width="4" stroke-linejoin="round"/><path d="M-24 -60 l14 14 M-10 -60 l-14 14 M12 -60 l14 14 M26 -60 l-14 14" stroke="${i}" stroke-width="4" stroke-linecap="round"/><ellipse cx="0" cy="-26" rx="8" ry="6" fill="${i}"/><ellipse cx="0" cy="-150" rx="40" ry="10" fill="none" stroke="${r.fill ?? "#ffd23f"}" stroke-width="7"/>`, `transform="translate(${j(a)} ${j(-60 - e)}) rotate(${j(a * .6)})" opacity="${j(v(t / .1, 0, 1) * .95)}"`);
		}
		case "caption": {
			let e = (r.text ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;"), a = r.variant ?? "title", o = v((1 - t) / .12, 0, 1);
			if (a === "place") {
				let n = wo(v(t / .12, 0, 1));
				return Oo(`<rect x="0" y="-44" width="${e.length * 28 + 70}" height="72" fill="#0a0414" fill-opacity="0.7"/><rect x="0" y="-44" width="8" height="72" fill="${r.fill ?? "#e8414f"}"/><text x="34" y="8" font-family="Georgia, serif" font-style="italic" font-size="52" fill="#ffffff">${e}</text>`, `transform="translate(${j((n - 1) * 600)} 0)" opacity="${j(o)}"`);
			}
			let s = {
				title: {
					size: 150,
					fill: "#ffd23f",
					line: "#1d1a2b",
					rot: -5
				},
				impact: {
					size: 140,
					fill: "#ff2a3c",
					line: "#ffffff",
					rot: -3
				},
				ko: {
					size: 230,
					fill: "#ffd23f",
					line: "#c0122a",
					rot: -8
				}
			}[a] ?? {
				size: 150,
				fill: "#ffd23f",
				line: "#1d1a2b",
				rot: -5
			}, c = Co(v(t / .15, 0, 1)), l = a === "impact" ? Math.sin(n * 69) * 6 : 0;
			return Oo(`<text x="0" y="${j(s.size * .35)}" font-family="'Arial Black', Impact, sans-serif" font-weight="900" font-size="${s.size}" text-anchor="middle" fill="${r.fill ?? s.fill}" stroke="${i === "#1D2833" ? s.line : i}" stroke-width="${j(s.size * .12)}" stroke-linejoin="round" paint-order="stroke" letter-spacing="4">${e}</text>`, `transform="translate(${j(l)} ${j(-l / 2)}) rotate(${s.rot}) scale(${j(c)})" opacity="${j(o)}"`);
		}
		case "gloom": {
			let e = wo(v(t / .3, 0, 1));
			return Oo([
				-30,
				-10,
				10,
				30
			].map((t, r) => {
				let a = 30 + r % 2 * 12, o = Math.sin(n * 3 + r) * 3;
				return `<path d="M${t} ${j(-96 + (1 - e) * -20)} q${j(4 + o)} ${j(a / 4)} 0 ${j(a / 2)} q${j(-4 - o)} ${j(a / 4)} 0 ${j(a / 2)}" fill="none" stroke="${i}" stroke-width="3.5" stroke-linecap="round" opacity="0.8"/>`;
			}).join(""), `opacity="${j(s)}"`);
		}
	}
}
//#endregion
//#region ../../../../../../private/tmp/pencil-animestudio-source/packages/core/src/particles.ts
var Vo = [
	"circle",
	"streak",
	"drop",
	"flake",
	"leaf",
	"confetti",
	"spark",
	"debris",
	"puff",
	"bubble"
], Ho = [
	"dustTrail",
	"sparks",
	"debris",
	"rain",
	"snow",
	"leaves",
	"confetti",
	"smoke",
	"bubbles"
], Uo = [
	"point",
	"line",
	"area"
], Wo = [
	"world",
	"local",
	"screen"
], Go = ["behind", "over"], Ko = [
	"bounce",
	"stop",
	"die"
], qo = 1e5, Jo = 2e3, Yo = .16, Xo = {
	shape: "circle",
	emitter: "point",
	width: 0,
	height: 0,
	rate: 0,
	burst: 0,
	max: Jo,
	prewarm: !1,
	lifetime: [1, 1.5],
	speed: [80, 160],
	direction: -90,
	spread: 40,
	gravity: [0, 0],
	wind: [0, 0],
	drag: 0,
	size: [6],
	vary: .3,
	opacity: [
		1,
		1,
		0
	],
	color: ["#ffffff"],
	inkWidth: 2.5,
	rotation: [0, 360],
	spin: [0, 0],
	sway: 0,
	swayRate: .5,
	onGround: "bounce",
	bounce: .4,
	friction: .6,
	splash: !1,
	inherit: 0,
	whenMoving: 0,
	space: "world",
	layer: "over"
}, Zo = "#1D2833", Qo = {
	dustTrail: {
		shape: "puff",
		emitter: "line",
		width: 50,
		rate: 22,
		whenMoving: 60,
		inherit: -.12,
		lifetime: [.45, .75],
		speed: [20, 60],
		direction: -90,
		spread: 80,
		gravity: [0, -40],
		drag: 2.5,
		size: [
			12,
			30,
			40
		],
		vary: .35,
		opacity: [
			.95,
			.85,
			0
		],
		color: ["#f1e6d2"],
		ink: "#a8977a",
		inkWidth: 2.5,
		layer: "behind"
	},
	sparks: {
		shape: "spark",
		burst: 28,
		rate: 0,
		lifetime: [.25, .6],
		speed: [350, 950],
		direction: -90,
		spread: 360,
		gravity: [0, 1400],
		drag: 2.2,
		size: [
			8,
			6,
			2.5
		],
		vary: .4,
		opacity: [
			1,
			1,
			0
		],
		color: [
			"#ffffff",
			"#ffe066",
			"#ff7a1a"
		],
		layer: "over"
	},
	debris: {
		shape: "debris",
		burst: 14,
		rate: 0,
		lifetime: [1.8, 2.6],
		speed: [280, 760],
		direction: -90,
		spread: 110,
		gravity: [0, 1800],
		drag: .3,
		size: [16],
		vary: .5,
		opacity: [
			1,
			1,
			1,
			1,
			0
		],
		palette: [
			"#8a7f72",
			"#6f655b",
			"#a59a8b",
			"#5a5048"
		],
		ink: Zo,
		inkWidth: 2.5,
		spin: [-540, 540],
		ground: "origin",
		onGround: "bounce",
		bounce: .35,
		friction: .55,
		layer: "over"
	},
	rain: {
		shape: "streak",
		emitter: "line",
		rate: 340,
		prewarm: !0,
		lifetime: [2, 2],
		speed: [1500, 1800],
		direction: 100,
		spread: 2,
		size: [3],
		vary: .3,
		opacity: [.8],
		color: ["#f2f8ff"],
		onGround: "die",
		splash: !0,
		space: "screen",
		layer: "over",
		max: 4e3
	},
	snow: {
		shape: "flake",
		emitter: "line",
		rate: 40,
		prewarm: !0,
		lifetime: [16, 22],
		speed: [60, 120],
		direction: 90,
		spread: 25,
		size: [5],
		vary: .55,
		opacity: [1],
		color: ["#ffffff"],
		sway: 30,
		swayRate: .5,
		onGround: "die",
		space: "screen",
		layer: "over"
	},
	leaves: {
		shape: "leaf",
		emitter: "line",
		rate: 3,
		prewarm: !0,
		lifetime: [12, 16],
		speed: [70, 120],
		direction: 92,
		spread: 30,
		wind: [40, 0],
		size: [18],
		vary: .3,
		opacity: [1],
		palette: [
			"#e8833a",
			"#d9542b",
			"#f2b13d",
			"#9fbf4a"
		],
		ink: Zo,
		inkWidth: 2,
		spin: [-90, 90],
		sway: 60,
		swayRate: .4,
		onGround: "die",
		space: "screen",
		layer: "over"
	},
	confetti: {
		shape: "confetti",
		burst: 140,
		rate: 0,
		lifetime: [3, 4.5],
		speed: [800, 1400],
		direction: -90,
		spread: 70,
		gravity: [0, 520],
		drag: 1.5,
		sway: 25,
		swayRate: 1.2,
		ground: "origin",
		onGround: "stop",
		size: [9],
		vary: .3,
		opacity: [
			1,
			1,
			1,
			0
		],
		palette: [
			"#ff4f6d",
			"#ffc93c",
			"#2ec4b6",
			"#4f8cff",
			"#a66bff",
			"#ff8a3d"
		],
		spin: [-720, 720],
		layer: "over"
	},
	smoke: {
		shape: "puff",
		rate: 5,
		lifetime: [2.6, 3.4],
		speed: [90, 140],
		direction: -90,
		spread: 35,
		gravity: [0, -60],
		wind: [30, 0],
		drag: .5,
		size: [
			16,
			44,
			64,
			34
		],
		vary: .25,
		opacity: [
			1,
			1,
			1,
			.7,
			0
		],
		color: ["#f2f2f5", "#c9c9d2"],
		ink: "#7d7d8c",
		inkWidth: 2.5,
		layer: "over"
	},
	bubbles: {
		shape: "bubble",
		rate: 4,
		lifetime: [2.2, 3.4],
		speed: [60, 110],
		direction: -90,
		spread: 20,
		gravity: [0, -30],
		drag: .5,
		sway: 14,
		swayRate: 1,
		size: [15],
		vary: .5,
		opacity: [
			.95,
			.95,
			.95,
			0
		],
		color: ["#cfeeff"],
		ink: "#f2fbff",
		inkWidth: 3,
		layer: "over"
	}
}, $o = (e) => typeof e == "number" ? [e, e] : [Math.min(e[0], e[1]), Math.max(e[0], e[1])], es = (e, t) => typeof e == "number" ? t ? [e, 0] : [0, e] : e, ts = (e) => Array.isArray(e) ? e.length ? e : [] : [e];
function ns(e) {
	let t = {
		...Xo,
		...e.preset ? Qo[e.preset] : {}
	};
	e.shape && (t.shape = e.shape), e.emitter && (t.emitter = e.emitter), e.width !== void 0 && (t.width = e.width), e.height !== void 0 && (t.height = e.height), e.emitter && e.width === void 0 && e.emitter !== "point" && !t.width && (t.width = 200), e.emitter === "area" && e.height === void 0 && !t.height && (t.height = 200), e.rate !== void 0 && (t.rate = e.rate), e.burst !== void 0 && (t.burst = e.burst), e.max !== void 0 && (t.max = e.max), e.prewarm !== void 0 && (t.prewarm = e.prewarm), e.lifetime !== void 0 && (t.lifetime = $o(e.lifetime)), e.speed !== void 0 && (t.speed = $o(e.speed)), e.direction !== void 0 && (t.direction = e.direction), e.spread !== void 0 && (t.spread = e.spread), e.gravity !== void 0 && (t.gravity = es(e.gravity, !1)), e.wind !== void 0 && (t.wind = es(e.wind, !0)), e.drag !== void 0 && (t.drag = e.drag), e.size !== void 0 && (t.size = ts(e.size)), e.vary !== void 0 && (t.vary = e.vary), e.opacity !== void 0 && (t.opacity = ts(e.opacity)), e.color !== void 0 && (t.color = ts(e.color), e.palette || delete t.palette), e.palette !== void 0 && (t.palette = e.palette), e.ink !== void 0 && (e.ink === "none" ? delete t.ink : t.ink = e.ink), e.inkWidth !== void 0 && (t.inkWidth = e.inkWidth), e.rotation !== void 0 && (t.rotation = $o(e.rotation)), e.spin !== void 0 && (t.spin = $o(e.spin)), e.sway !== void 0 && (t.sway = e.sway), e.swayRate !== void 0 && (t.swayRate = e.swayRate), e.ground !== void 0 && (e.ground === !1 ? delete t.ground : t.ground = e.ground === !0 ? "origin" : e.ground), e.onGround && (t.onGround = e.onGround), e.bounce !== void 0 && (t.bounce = e.bounce), e.friction !== void 0 && (t.friction = e.friction), e.splash !== void 0 && (t.splash = e.splash), e.inherit !== void 0 && (t.inherit = e.inherit), e.whenMoving !== void 0 && (t.whenMoving = e.whenMoving === !0 ? 60 : e.whenMoving === !1 ? 0 : e.whenMoving), e.space && (t.space = e.space), e.layer && (t.layer = e.layer);
	let n = e.scale ?? 1;
	return n !== 1 && (t.width *= n, t.height *= n, t.speed = [t.speed[0] * n, t.speed[1] * n], t.gravity = [t.gravity[0] * n, t.gravity[1] * n], t.wind = [t.wind[0] * n, t.wind[1] * n], t.size = t.size.map((e) => e * n), t.sway *= n, t.inkWidth *= n), !t.rate && !t.burst && (t.rate = 20), t.size.length || (t.size = [Xo.size[0]]), t.opacity.length || (t.opacity = [1]), t.color.length || (t.color = [Xo.color[0]]), t;
}
function rs(e) {
	let t = e.settings, n = t.lifetime[1], r = t.rate > 0 ? Math.min(t.rate, t.max / Math.max(n, .001)) : 0, i = e.start - (t.prewarm ? n : 0), a = e.start + e.duration;
	return {
		lifeMax: n,
		rate: r,
		emitStart: i,
		emitEnd: a,
		count: r > 0 ? Math.min(qo, Math.max(0, Math.floor((a - i) * r))) : 0,
		burst: Math.min(t.burst, t.max, qo)
	};
}
function is(e) {
	let { lifeMax: t, emitEnd: n } = rs(e);
	return n + t + (e.settings.splash ? Yo : 0);
}
function as(e, t, n) {
	if (t.rest) return [t.p, [0, 0]];
	let r = e.drag, [i, a] = e.gravity, [o, s] = e.wind;
	if (r <= 1e-6) {
		let e = t.v[0] + o, r = t.v[1] + s;
		return [[t.p[0] + e * n + .5 * i * n * n, t.p[1] + r * n + .5 * a * n * n], [e + i * n, r + a * n]];
	}
	let c = o + i / r, l = s + a / r, u = Math.exp(-r * n), d = (1 - u) / r;
	return [[t.p[0] + c * n + (t.v[0] - c) * d, t.p[1] + l * n + (t.v[1] - l) * d], [c + (t.v[0] - c) * u, l + (t.v[1] - l) * u]];
}
function os(e, t, n, r, i) {
	let a = n;
	for (let o = 1; o <= 24; o++) {
		let s = n + (r - n) * o / 24, [c] = as(e, t, s - t.a);
		if (c[1] >= i) {
			let n = a, r = s;
			for (let a = 0; a < 22; a++) {
				let a = (n + r) / 2;
				as(e, t, a - t.a)[0][1] >= i ? r = a : n = a;
			}
			return r;
		}
		a = s;
	}
}
function ss(e, t) {
	if (e.length === 1) return e[0];
	let n = v(t, 0, 1) * (e.length - 1), r = Math.min(e.length - 2, Math.floor(n));
	return e[r] + (e[r + 1] - e[r]) * (n - r);
}
function cs(e, t) {
	if (e.length === 1) return e[0];
	let n = v(t, 0, 1) * (e.length - 1), r = Math.min(e.length - 2, Math.floor(n));
	return R(e[r], e[r + 1], Math.round((n - r) * 8) / 8);
}
function ls(e, t, n) {
	let r = e.settings, i = rs(e), a = O((e.seed ^ Math.imul(t + 1, 2654435761)) >>> 0), o = t < i.burst ? e.start + a() * .03 : i.emitStart + (t - i.burst + .1 + a() * .8) / i.rate, s = r.lifetime[0] + a() * (r.lifetime[1] - r.lifetime[0]), l = n(o), u = Math.hypot(l.velocity[0], l.velocity[1]), d = r.whenMoving > 0 && u < r.whenMoving, f = l.flip ? -1 : 1, p = 0, m = 0;
	r.emitter === "line" ? p = (a() - .5) * r.width : r.emitter === "area" && (p = (a() - .5) * r.width, m = (a() - .5) * r.height);
	let h = [l.at[0] + p * f, l.at[1] + m], g = (r.direction + (a() - .5) * r.spread) * c, _ = r.speed[0] + a() * (r.speed[1] - r.speed[0]), v = [Math.cos(g) * _ * f + l.velocity[0] * r.inherit, Math.sin(g) * _ + l.velocity[1] * r.inherit], y = 1 + (a() * 2 - 1) * r.vary, b = r.rotation[0] + a() * (r.rotation[1] - r.rotation[0]), x = (r.spin[0] + a() * (r.spin[1] - r.spin[0])) * f, S = r.palette?.length ? r.palette[Math.floor(a() * r.palette.length) % r.palette.length] : void 0, C = a() * Math.PI * 2, w = r.swayRate * (.7 + a() * .6), T = r.shape === "debris" ? Array.from({ length: 5 + Math.floor(a() * 3) }, () => .65 + a() * .45) : void 0, E = a(), D;
	r.ground !== void 0 && (D = r.ground === "origin" ? r.space === "world" && e.worldGround !== void 0 ? e.worldGround : l.at[1] : typeof r.ground == "number" ? r.ground : r.ground[0] + E * (r.ground[1] - r.ground[0]));
	let k = [{
		a: 0,
		p: h,
		v
	}], A = s, j = !1;
	if (D !== void 0 && h[1] <= D) for (let e = 0; e < 6; e++) {
		let t = k[k.length - 1], n = os(r, t, t.a, s, D);
		if (n === void 0) break;
		let [i, a] = as(r, t, n - t.a), o = [i[0], D];
		if (r.onGround === "die") {
			A = n, j = !0;
			break;
		}
		let c = -a[1] * r.bounce;
		if (r.onGround === "stop" || c < 60 || e === 5) {
			k.push({
				a: n,
				p: o,
				v: [0, 0],
				rest: !0
			});
			break;
		}
		k.push({
			a: n,
			p: o,
			v: [a[0] * r.friction, -c]
		});
	}
	return {
		born: o,
		life: s,
		end: A,
		landed: j,
		segs: k,
		size: y,
		rot: b,
		spin: x,
		fill: S,
		swayPhase: C,
		swayRate: w,
		radii: T,
		...d ? { skip: d } : {}
	};
}
var U = (e) => {
	let t = Math.round(e * 10) / 10;
	return t === 0 ? "0" : String(t);
}, us = (e, t, n) => `M${U(e - n)} ${U(t)}a${U(n)} ${U(n)} 0 1 0 ${U(2 * n)} 0a${U(n)} ${U(n)} 0 1 0 ${U(-2 * n)} 0Z`;
function ds(e, t, n, r, i, a) {
	let o = "";
	for (let s = 0; s < a.length; s += 2) {
		let c = a[s] * n, l = a[s + 1] * n;
		o += `${s ? "L" : "M"}${U(e + c * r - l * i)} ${U(t + c * i + l * r)}`;
	}
	return o + "Z";
}
var fs = {
	drop: [
		1,
		0,
		.7,
		.7,
		0,
		1,
		-.9,
		.55,
		-2.6,
		0,
		-.9,
		-.55,
		0,
		-1,
		.7,
		-.7
	],
	spark: [
		1.2,
		0,
		0,
		.55,
		-3.4,
		0,
		0,
		-.55
	],
	leaf: [
		1.25,
		0,
		.75,
		.42,
		0,
		.62,
		-.75,
		.42,
		-1.15,
		.08,
		-1.55,
		.06,
		-1.55,
		-.06,
		-1.15,
		-.08,
		-.75,
		-.42,
		0,
		-.62,
		.75,
		-.42
	],
	flake: Array.from({ length: 12 }, (e, t) => {
		let n = t * Math.PI / 6, r = t % 2 ? .72 : 1;
		return [Math.cos(n) * r, Math.sin(n) * r];
	}).flat()
};
function ps(e, t, n, r) {
	let i = e.settings, a = rs(e);
	if (t < e.start || t > is(e)) return "";
	let o = /* @__PURE__ */ new Map(), s = [], l = i.color[0], u = (a) => {
		let l = e.cache.get(a);
		if (l || (l = ls(e, a, n), e.cache.set(a, l)), l.skip) return;
		let u = t - l.born;
		if (u < 0) return;
		if (u >= l.end) {
			if (l.landed && i.splash && u < l.end + Yo) {
				let [e] = as(i, l.segs[l.segs.length - 1], l.end - l.segs[l.segs.length - 1].a), t = (u - l.end) / Yo, n = (3 + 11 * t) * l.size * (i.size[0] / 2.2);
				s.push(`M${U(e[0] - n)} ${U(e[1])}a${U(n)} ${U(n * .3)} 0 1 0 ${U(2 * n)} 0a${U(n)} ${U(n * .3)} 0 1 0 ${U(-2 * n)} 0`);
				let r = 14 * t * (1 - t) * 4 * l.size;
				s.push(`M${U(e[0] - n * .7)} ${U(e[1] - r)}h0.1M${U(e[0] + n * .6)} ${U(e[1] - r * .8)}h0.1`);
			}
			return;
		}
		if (u > l.life) return;
		let d = u / l.life, f = 0;
		for (let e = 1; e < l.segs.length; e++) l.segs[e].a <= u && (f = e);
		let p = l.segs[f], [m, h] = as(i, p, u - p.a), g = p.rest ? p.a : u, _ = m[0], y = m[1];
		i.sway && (_ += i.sway * Math.sin(Math.PI * 2 * l.swayRate * g + l.swayPhase));
		let b = ss(i.size, d) * l.size, x = ss(i.opacity, d);
		if (b <= .05 || x <= .01) return;
		let S = !r || _ >= r[0] && _ <= r[2] && y >= r[1] && y <= r[3];
		if (r && !S) {
			let e = b * 4 + 120;
			if (_ < r[0] - e || _ > r[2] + e || y < r[1] - e || y > r[3] + e) return;
		}
		let C = l.fill ?? cs(i.color, d), w = (l.rot + l.spin * g) * c, T = Math.hypot(h[0], h[1]), E = T > 1 ? Math.atan2(h[1], h[0]) : w, D = C, O = C, k;
		switch (i.shape) {
			case "circle":
			case "puff":
			case "bubble":
				k = us(_, y, b);
				break;
			case "streak": {
				let e = Math.max(b * 4, T * .05), t = Math.cos(E), n = Math.sin(E);
				k = `M${U(_ - n * b * .5)} ${U(y + t * b * .5)}L${U(_ + t * b * .6)} ${U(y + n * b * .6)}L${U(_ + n * b * .5)} ${U(y - t * b * .5)}L${U(_ - t * e)} ${U(y - n * e)}Z`;
				break;
			}
			case "drop":
				k = ds(_, y, b, Math.cos(E), Math.sin(E), fs.drop);
				break;
			case "spark": {
				let e = v(T / 500, .35, 2.2), t = Math.cos(E), n = Math.sin(E), r = fs.spark.map((t, n) => n % 2 == 0 && t < 0 ? t * e : t);
				k = ds(_, y, b, t, n, r);
				break;
			}
			case "flake":
				k = b < 3.5 ? us(_, y, b) : ds(_, y, b, Math.cos(w), Math.sin(w), fs.flake);
				break;
			case "leaf": {
				w += .6 * Math.sin(Math.PI * 2 * l.swayRate * g + l.swayPhase + 1.2);
				let e = Math.cos(w), t = Math.sin(w), n = Math.cos(Math.PI * 2 * l.swayRate * .5 * g + l.swayPhase), r = .35 + .65 * Math.abs(n), i = fs.leaf.map((e, t) => t % 2 ? e * r : e);
				k = ds(_, y, b, e, t, i), n < 0 && (O = R(C, "#3a2414", .18), D = O);
				break;
			}
			case "confetti": {
				let e = Math.cos(Math.PI * 2 * l.swayRate * 1.3 * g + l.swayPhase), t = Math.max(.12, Math.abs(e)) * .55;
				k = ds(_, y, b, Math.cos(w), Math.sin(w), [
					-1,
					-t,
					1,
					-t,
					1,
					t,
					-1,
					t
				]), e < 0 && (O = R(C, "#000000", .22), D = O);
				break;
			}
			case "debris": {
				let e = Math.cos(w), t = Math.sin(w), n = l.radii.length, r = l.radii.flatMap((e, t) => [Math.cos(t / n * Math.PI * 2) * e, Math.sin(t / n * Math.PI * 2) * e * .8]);
				k = ds(_, y, b, e, t, r);
				break;
			}
		}
		let A = Math.round(x * 16) / 16;
		D += `|${A}`;
		let j = o.get(D);
		if (j || (j = {
			fill: O,
			opacity: A,
			d: []
		}, o.set(D, j)), j.d.push(k), S && (j.seen = !0), i.shape === "leaf") {
			let e = Math.cos(w), t = Math.sin(w);
			(j.detail ??= []).push(`M${U(_ + e * b * 1)} ${U(y + t * b * 1)}L${U(_ - e * b * 1.4)} ${U(y - t * b * 1.4)}`);
		} else i.shape === "bubble" ? (j.shine ??= []).push(us(_ - b * .38, y - b * .38, b * .22)) : i.shape === "puff" && (j.light ??= []).push(us(_ - b * .16, y - b * .2, b * .8));
	};
	for (let e = 0; e < a.burst; e++) u(e);
	if (a.count > 0) {
		let e = Math.max(0, Math.floor((t - a.lifeMax - Yo - a.emitStart) * a.rate) - 1), n = Math.min(a.count - 1, Math.ceil((t - a.emitStart) * a.rate) + 1);
		for (let t = e; t <= n; t++) u(a.burst + t);
	}
	let d = "", f = i.ink, p = U(i.inkWidth);
	for (let e of o.values()) {
		let t = e.d.join(""), n = e.opacity < 1 ? ` fill-opacity="${e.opacity}" stroke-opacity="${e.opacity}"` : "", r = e.seen ? e.opacity < 1 ? ` opacity="${e.opacity}"` : "" : n;
		if (i.shape === "puff") {
			let n = R(e.fill, "#3b3f55", .16);
			d += `<g${r}>${f ? `<path d="${t}" fill="${f}" stroke="${f}" stroke-width="${U(i.inkWidth * 2)}"/>` : ""}<path d="${t}" fill="${n}"/><path d="${e.light.join("")}" fill="${e.fill}"/></g>`;
		} else if (i.shape === "bubble") d += `<g${r}><path d="${t}" fill="${e.fill}" fill-opacity="0.35"${f ? ` stroke="${f}" stroke-width="${p}"` : ""}/><path d="${e.shine.join("")}" fill="#ffffff"/></g>`;
		else {
			let r = f && i.shape !== "streak" && i.shape !== "spark" ? ` stroke="${f}" stroke-width="${p}" stroke-linejoin="round"` : "";
			d += `<path d="${t}" fill="${e.fill}"${r}${n}/>`, e.detail && f && (d += `<path d="${e.detail.join("")}" fill="none" stroke="${f}" stroke-width="${U(i.inkWidth * .7)}" stroke-linecap="round"${n}/>`);
		}
	}
	return s.length && (d += `<path d="${s.join("")}" fill="none" stroke="${l}" stroke-width="${U(Math.max(1.2, i.size[0] * .7))}" stroke-linecap="round" stroke-opacity="${ss(i.opacity, .9)}"/>`), d;
}
var ms = (e, t) => D(t === void 0 ? `particles${e}` : `particles-seed:${t}`);
function hs(e, t, n) {
	let r = ns(e), i = n.width, a = n.height, o = e.x, s = e.y;
	if (Math.sin(r.direction * c) > .5 && r.emitter !== "point" && !e.actor && !e.prop && o === void 0 && s === void 0) {
		let t = (r.speed[0] + r.speed[1]) / 2, n = (Math.cos(r.direction * c) * t + r.wind[0]) / Math.max(1, Math.sin(r.direction * c) * t + r.wind[1]) * a;
		o = i / 2 - n / 2, s = -40, e.width === void 0 && (r.width = (i + Math.abs(n)) * 1.15 + r.sway * 2);
	}
	return r.space === "screen" && r.onGround === "die" && e.ground === void 0 && r.ground === void 0 && (r.ground = e.preset === "rain" ? [a * .62, a * 1.02] : a + 40), {
		seed: ms(t, e.seed),
		start: e.at,
		duration: e.duration ?? (r.rate > 0 ? Math.max(0, n.duration - e.at) : 0),
		settings: r,
		...e.actor ? { actor: e.actor } : {},
		...e.anchor ? { anchor: e.anchor } : {},
		...e.prop ? { prop: e.prop } : {},
		offset: e.offset ?? [0, 0],
		x: o ?? i / 2,
		y: s ?? a / 2,
		...e.z === void 0 ? {} : { z: e.z },
		...n.worldGround === void 0 ? {} : { worldGround: n.worldGround },
		cache: /* @__PURE__ */ new Map()
	};
}
//#endregion
//#region ../../../../../../private/tmp/pencil-animestudio-source/packages/core/src/scene/stageActions.ts
function gs(e, t, n) {
	let { doc: r, rigCache: i, actorIds: a, propIds: o, layers: s, speedOf: c, depthOf: l, cameraBuffers: u, lightingBuffer: d, audioEvent: f, shakes: p, cameraSegments: m, punches: h, transitions: g, fx: _, particles: y, afterimages: b, stretches: x, smearSpans: S, timings: C } = e;
	switch (t.action) {
		case "camera": {
			let e = Ri(t.ease, "sineInOut"), r = t.blend ?? .6, i = t.follow !== void 0 || t.frame !== void 0;
			if (t.follow !== void 0) if (t.follow === null) m.push({
				kind: "hold",
				start: t.at
			});
			else {
				if (!a.has(t.follow)) throw new V(`camera can't follow unknown actor "${t.follow}"`, n);
				let e = {
					actor: t.follow,
					start: t.at,
					end: Infinity,
					offset: t.offset ?? [0, 0],
					lag: t.lag ?? .3,
					axes: t.axes ?? "x",
					deadZone: t.deadZone ?? [0, 0],
					lookAhead: t.lookAhead ?? 0,
					blend: r
				};
				m.push({
					kind: "follow",
					start: t.at,
					follow: e,
					zoom: t.zoom
				}), t.duration !== void 0 && m.push({
					kind: "hold",
					start: t.at + t.duration
				});
			}
			else if (t.frame !== void 0) if (t.frame === null) m.push({
				kind: "hold",
				start: t.at
			});
			else {
				for (let e of t.frame) if (!a.has(e) && !o.has(e)) throw new V(`camera can't frame unknown actor/prop "${e}"`, n);
				let e = {
					targets: t.frame,
					start: t.at,
					end: Infinity,
					padding: t.padding ?? 80,
					blend: r,
					minZoom: t.minZoom ?? .3,
					maxZoom: t.maxZoom ?? 4,
					lag: t.lag ?? .4,
					...t.band ? { band: t.band } : {},
					...t.on ? { on: t.on } : {},
					...t.lock !== void 0 && t.lock !== !1 ? { lock: t.lock === !0 ? 0 : t.lock } : {}
				};
				m.push({
					kind: "frame",
					start: t.at,
					frame: e
				}), t.duration !== void 0 && m.push({
					kind: "hold",
					start: t.at + t.duration
				});
			}
			else t.path ? m.push({
				kind: "path",
				start: t.at,
				duration: t.duration ?? 1,
				ease: e,
				points: t.path,
				zoom: t.zoom
			}) : (t.x !== void 0 || t.y !== void 0 || t.zoom !== void 0 || t.rotation !== void 0) && m.push({
				kind: "move",
				start: t.at,
				duration: t.duration ?? 1,
				ease: e,
				x: t.x,
				y: t.y,
				zoom: t.zoom,
				rotation: t.rotation
			});
			let s = i ? r : t.duration ?? 1;
			for (let n of [
				"handheld",
				"dolly",
				"blur",
				"focusRange",
				"motionBlur"
			]) {
				let r = t[n];
				r !== void 0 && u[n].transition(t.at, r, s, e);
			}
			if (t.focus !== void 0) {
				let r = typeof t.focus == "string" ? l(t.focus, n) : t.focus;
				u.focus.transition(t.at, r, s, e);
			}
			t.punch !== void 0 && h.push({
				start: t.at,
				duration: i || !t.duration ? .4 : t.duration,
				amount: t.punch
			});
			return;
		}
		case "transition": {
			let e = {
				fade: .8,
				iris: 1.2,
				wipe: .8,
				flash: .3
			};
			if (typeof t.target == "string" && !a.has(t.target) && !o.has(t.target)) throw new V(`transition target "${t.target}" is not an actor or prop`, n);
			g.push({
				type: t.type,
				start: t.at,
				duration: t.duration ?? e[t.type],
				mode: t.mode ?? "outIn",
				color: t.color ?? (t.type === "flash" ? "#FFFFFF" : "#000000"),
				direction: t.direction ?? "right",
				target: t.target
			});
			return;
		}
		case "shake":
			p.push({
				start: t.at,
				duration: t.duration ?? .5,
				amount: t.amount ?? 10,
				frequency: t.frequency ?? 12,
				seed: D(`shake${p.length}`)
			});
			return;
		case "sound": {
			let e = t.duration ?? (t.loop ? Math.max(0, r.duration - t.at) : void 0);
			f(t.audio, t.at, t.volume ?? 1, n, {
				kind: "sound",
				...t.from ? { trimStart: t.from } : {},
				maxDuration: e,
				loop: t.loop,
				fadeIn: t.fadeIn,
				fadeOut: t.fadeOut,
				duck: t.duck
			});
			return;
		}
		case "fx": {
			if (t.actor) {
				ea(e, t.actor, n);
				let r = i.get(t.actor);
				if (t.anchor && t.anchor !== "origin" && t.anchor !== "body" && !r.anchors[t.anchor]) throw new V(`unknown anchor "${t.anchor}" on actor "${t.actor}". Known anchors: ${Object.keys(r.anchors).join(", ") || "none"}, origin, body.`, n);
			}
			if (t.prop && !o.has(t.prop)) throw new V(`unknown prop "${t.prop}". Known props: ${[...o].join(", ") || "none"}.`, n);
			let s = za(t.type);
			if (t.layer && !go.includes(t.type) && !s) throw new V(`fx "${t.type}" has no layer: only ${go.join(" and ")} and the effects library take one (the others are placed by their type).`, n);
			if (t.layer === "replace" && s) throw new V(`fx "${t.type}" takes layer "behind" or "over" ("replace" is only for ${go.join(" and ")}).`, n);
			if (typeof t.to == "string" && !a.has(t.to) && !o.has(t.to)) throw new V(`unknown target "${t.to}" (not an actor or a prop id).`, n);
			if (t.style !== void 0) {
				let e = yo.includes(t.style), r = bo.includes(t.style);
				if (t.type === "caption" && !e) throw new V(`caption style "${t.style}" is not a caption look. Use one of: ${yo.join(", ")}.`, n);
				if (t.type === "speech" && !r) throw new V(`speech style "${t.style}" is not a balloon look. Use one of: ${bo.join(", ")}.`, n);
				if (t.type === "impactFrame" && (e || r)) throw new V(`impactFrame style "${t.style}" is a ${e ? "caption" : "balloon"} look. Use one of: flash, silhouette, invert, posterize.`, n);
				if (t.type !== "caption" && t.type !== "impactFrame" && t.type !== "speech") throw new V(`fx "${t.type}" has no style: only caption, speech and impactFrame take one.`, n);
			}
			let c = qi(t.type, t.style, r.width, r.height);
			_.push({
				type: t.type,
				start: t.at,
				duration: t.duration ?? So[t.type],
				actor: t.actor,
				anchor: t.anchor,
				...t.prop ? { prop: t.prop } : {},
				offset: t.offset ?? [0, 0],
				x: t.x ?? c[0],
				y: t.y ?? c[1],
				scale: t.scale ?? 1,
				color: t.color ?? "#1D2833",
				fill: t.fill,
				seed: D(`fx${_.length}:${t.type}`),
				...t.text === void 0 ? {} : { text: t.text },
				...t.style ? { variant: t.style } : {},
				...t.angle === void 0 ? {} : { angle: t.angle },
				...go.includes(t.type) ? { layer: t.layer ?? "behind" } : {},
				...s ? { layer: t.layer ?? Ra[t.type] } : {},
				...t.to === void 0 ? {} : { to: t.to },
				...t.tilt === void 0 ? {} : { tilt: t.tilt }
			});
			return;
		}
		case "particles":
			if (t.actor) {
				let r = ea(e, t.actor, n).rig;
				if (t.anchor && t.anchor !== "origin" && t.anchor !== "body" && !r.anchors[t.anchor]) throw new V(`unknown anchor "${t.anchor}" on actor "${t.actor}". Known anchors: ${Object.keys(r.anchors).join(", ") || "none"}, origin, body.`, n);
			}
			if (t.prop && !o.has(t.prop)) throw new V(`unknown prop "${t.prop}". Known props: ${[...o].join(", ") || "none"}.`, n);
			if (t.actor && t.prop) throw new V("particles: attach to an actor or a prop, not both.", n);
			if ((t.actor || t.prop) && t.space === "screen") throw new V("particles: an emitter in \"screen\" space cannot be attached to an actor or a prop (use \"world\" or \"local\").", n);
			if (t.space === "local" && !t.actor && !t.prop) throw new V("particles: \"local\" space needs an actor or a prop to move with.", n);
			y.push(hs(t, y.length, {
				width: r.width,
				height: r.height,
				duration: r.duration,
				worldGround: r.world?.ground
			}));
			return;
		case "light":
			d(t.channel, n).transition(t.at, t.value, t.duration ?? 0, Ri(t.ease, "sineInOut"));
			return;
		case "afterimage":
			ea(e, t.actor, n), b.push({
				actor: t.actor,
				start: t.at,
				duration: t.duration ?? di.duration,
				count: t.count ?? di.count,
				spacing: t.spacing ?? 0,
				color: t.color ?? di.color,
				tint: t.tint ?? di.tint,
				opacity: t.opacity ?? di.opacity
			});
			return;
		case "timing":
			t.actor !== void 0 && ea(e, t.actor, n), C.push({
				at: t.at,
				...t.actor === void 0 ? {} : { actor: t.actor },
				twos: Xi(t.twos, 1)
			});
			return;
		case "freeze":
			ea(e, t.actor, n), C.push({
				at: t.at,
				actor: t.actor,
				twos: 1,
				hold: t.duration
			});
			return;
		case "stretch": {
			let { rig: r } = ea(e, t.actor, n), i = t.anchor ?? yi.anchor;
			if (i !== "origin" && i !== "body" && !r.anchors[i]) throw new V(`unknown anchor "${i}" on actor "${t.actor}". Known anchors: ${Object.keys(r.anchors).join(", ") || "none"}, origin, body.`, n);
			x.push({
				actor: t.actor,
				start: t.at,
				duration: t.duration ?? yi.duration,
				amount: t.amount,
				angle: t.angle ?? yi.angle,
				anchor: i
			});
			return;
		}
		case "smear":
			ea(e, t.actor, n), S.push({
				actor: t.actor,
				start: t.at,
				end: t.at + (t.duration ?? .3),
				amount: v(t.amount ?? 1, 0, 1)
			});
			return;
		case "scroll": {
			let e = s.find((e) => e.id === t.layer);
			if (!e) throw new V(`unknown layer "${t.layer}". Known layers: ${s.map((e) => e.id).join(", ") || "none"}.`, n);
			e.scroll ??= {
				initial: [0, 0],
				keys: []
			}, e.scroll.keys.push({
				t: t.at,
				v: c(t.speed),
				ramp: t.duration ?? .3
			});
			return;
		}
		case "fall":
			Na(e, t, n);
			return;
		case "getUp":
			Pa(e, t, n);
			return;
	}
}
//#endregion
//#region ../../../../../../private/tmp/pencil-animestudio-source/packages/core/src/scene/types.ts
var _s = [
	"x",
	"y",
	"rotation",
	"scale",
	"opacity",
	"flip",
	"z"
], vs = [
	"x",
	"y",
	"zoom",
	"rotation",
	"handheld",
	"dolly",
	"focus",
	"blur",
	"focusRange",
	"motionBlur"
];
//#endregion
//#region ../../../../../../private/tmp/pencil-animestudio-source/packages/core/src/scene/actions.ts
function ys(e, t, n) {
	let { doc: r, assets: i, rigCache: a, walkClips: o, actorIds: s, propIds: c, props: l, channelBuffer: u, audioEvent: d, walksIn3d: f, walkSpans: p } = e;
	switch (t.action) {
		case "play": {
			let { buffers: r, rig: i } = ea(e, t.actor, n), a = i.clips[t.clip];
			if (!a) throw new V(`unknown clip "${t.clip}". Known clips: ${Object.keys(i.clips).join(", ") || "none"}.`, n);
			let o = t.speed ?? 1, s = t.loop ?? a.loop, c = Math.min(t.from ?? 0, s ? Infinity : a.duration), l = t.duration === void 0 ? s ? Infinity : t.at + Math.max(.001, (a.duration - c) / o) : t.at + t.duration;
			r.clips.push({
				clip: t.clip,
				start: t.at,
				end: l,
				speed: o,
				loop: s,
				fadeIn: t.fadeIn ?? .2,
				fadeOut: t.fadeOut ?? .2,
				layer: t.layer ?? 0,
				blend: t.blend ?? "override",
				weight: t.weight ?? 1,
				...c > 0 ? { offset: c } : {}
			});
			return;
		}
		case "set": {
			let { buffers: r, rig: i } = ea(e, t.actor, n), a = t.duration ?? 0, o = Ri(t.ease, "sineInOut");
			if (_s.includes(t.channel)) {
				r.placement[t.channel].transition(t.at, t.value, t.channel === "flip" || t.channel === "z" ? 0 : a, o);
				return;
			}
			let s = Pr(i, t.channel);
			if (s.kind === "control" && i.controls[s.name].type === "pose") {
				Qi(i, s.name, t.value, n), na(e, t.actor, s.name, t.value, t.at, a, o);
				return;
			}
			u(t.actor, t.channel).transition(t.at, t.value, a, o);
			return;
		}
		case "pose": {
			let { rig: r } = ea(e, t.actor, n);
			ta(r, "pose", t.control, n), Qi(r, t.control, t.value, n), na(e, t.actor, t.control, t.value, t.at, t.duration ?? .3, Ri(t.ease, "sineInOut"));
			return;
		}
		case "walkTo": {
			let { buffers: r, rig: i } = ea(e, t.actor, n);
			ka(e, t.actor, "walkTo", n);
			let a = t.clip ?? "walk", s = i.clips[a];
			if (!s) throw new V(`walkTo needs a "${a}" clip on "${i.name}". Known clips: ${Object.keys(i.clips).join(", ") || "none"}.`, n);
			let c = r.placement.x.valueAt(t.at), l = r.placement.y.valueAt(t.at), d = t.y ?? l;
			for (let [e, n] of [[r.placement.x, c], [r.placement.y, l]]) e.takeOver(t.at) && e.push({
				t: t.at,
				v: n,
				ease: "linear"
			});
			let m = Math.hypot(t.x - c, d - l);
			if (m < 1e-6) return;
			let h = t.duration ?? m / (t.speed ?? 220);
			p.push({
				actor: t.actor,
				path: n,
				start: t.at,
				end: t.at + h
			});
			let g = Math.min(.3, h / 3), _ = m / (h - g), v = _ * g / 2, y = (t.x - c) / m, b = (d - l) / m;
			for (let [e, n, i, a] of [[
				r.placement.x,
				c,
				t.x,
				y
			], [
				r.placement.y,
				l,
				d,
				b
			]]) if (!(Math.abs(i - n) < 1e-9)) {
				if (t.ease) {
					e.transition(t.at, i, h, t.ease, n);
					continue;
				}
				e.push({
					t: t.at,
					v: n,
					ease: "linear"
				}, {
					t: t.at + g,
					v: n + a * v,
					ease: zi
				}, {
					t: t.at + h - g,
					v: i - a * v,
					ease: "linear"
				}, {
					t: t.at + h,
					v: i,
					ease: Bi
				});
			}
			if (Math.abs(t.x - c) > 1e-6) {
				let n = !!r.placement.flip.valueAt(t.at), a = t.x < c, o = i.rig3d, s = o && "view" in i.controls ? u(t.actor, "controls.view") : void 0, l = s?.valueAt(t.at), d = typeof l == "string" ? l : l && typeof l == "object" && !Array.isArray(l) ? Object.entries(l).sort((e, t) => t[1] - e[1])[0]?.[0] ?? "profile" : "profile";
				if (n !== a && o && s && d in o.views && o.views[d] > 1 && o.views[d] < 179) {
					let n = o.views[d] > 90 ? "back" : "front", i = Math.min(Ui, h * .25) / 2;
					n in o.views ? (na(e, t.actor, "view", n, t.at, i, "sineIn"), r.placement.flip.transition(t.at + i, a, 0, "step"), na(e, t.actor, "view", d, t.at + i, i, "sineOut")) : r.placement.flip.transition(t.at, a, 0, "step");
				} else r.placement.flip.transition(t.at, a, 0, "step");
			}
			let x = r.placement.scale.valueAt(t.at), S = Math.abs(Array.isArray(x) ? x[0] : typeof x == "number" ? x : 1), C = t.ease !== void 0 && s.stride > 0, w = s.stride > 0 && S > 1e-6 ? (C ? m / h : _) / (s.stride * S / s.duration) : 1, T = {
				clip: a,
				start: t.at,
				end: t.at + h,
				speed: w,
				loop: !0,
				fadeIn: g,
				fadeOut: g,
				layer: 0,
				blend: "override",
				weight: 1,
				...C ? {
					ease: t.ease,
					easeSpan: h
				} : {}
			};
			r.clips.push(T), o.add(T), i.rig3d && s.stride > 0 && f.push({
				actor: t.actor,
				walk: T,
				from: t.at + g,
				to: t.at + h - g
			});
			return;
		}
		case "face": {
			let { buffers: r } = ea(e, t.actor, n);
			ka(e, t.actor, "face", n), r.placement.flip.transition(t.at, t.direction === "left", 0, "step");
			return;
		}
		case "mount": {
			let { buffers: r } = ea(e, t.actor, n), i = t.anchor ?? "seat";
			if (t.on !== null) {
				if (t.on === t.actor) throw new V(`"${t.actor}" cannot ride itself`, n);
				let e = a.get(t.on);
				if (!e) throw new V(`mount: unknown actor "${t.on}"`, n);
				if (!e.anchors[i]) throw new V(`mount: "${t.on}" has no anchor "${i}". Known anchors: ${Object.keys(e.anchors).join(", ") || "none"}.`, n);
			}
			let { rig: o } = ea(e, t.actor, n);
			for (let e of t.behind ?? []) if (!o.partIndex.has(e)) throw new V(`mount: unknown part "${e}" in "behind". Known parts: ${[...o.partIndex.keys()].join(", ")}.`, n);
			r.mounts.push({
				t: t.at,
				on: t.on,
				anchor: i,
				point: t.point ?? [0, 0],
				blend: t.duration ?? .3,
				...t.behind?.length ? { behind: t.behind } : {},
				...t.facing === "own" ? { own: !0 } : {}
			});
			return;
		}
		case "reach": {
			let { buffers: r, rig: i } = ea(e, t.actor, n);
			if (!i.ik.some((e) => e.id === t.chain)) throw new V(`reach: unknown IK chain "${t.chain}". Known chains: ${i.ik.map((e) => e.id).join(", ") || "none"}.`, n);
			let o = t.target;
			if (o && !Array.isArray(o) && "prop" in o) {
				if (!l.some((e) => e.id === o.prop)) throw new V(`reach: unknown prop "${o.prop}"`, n);
			} else if (o && !Array.isArray(o)) {
				let e = a.get(o.actor);
				if (!e) throw new V(`reach: unknown actor "${o.actor}"`, n);
				if (!e.anchors[o.anchor]) throw new V(`reach: "${o.actor}" has no anchor "${o.anchor}". Known anchors: ${Object.keys(e.anchors).join(", ") || "none"}.`, n);
			}
			let s = r.reach.get(t.chain) ?? [];
			s.push({
				t: t.at,
				target: o ?? null,
				blend: t.duration ?? .3
			}), r.reach.set(t.chain, s);
			return;
		}
		case "lookAt": {
			let { buffers: r, rig: i } = ea(e, t.actor, n), a = ta(i, "aim", t.control, n);
			if (typeof t.target == "string" && !s.has(t.target) && !c.has(t.target)) throw new V(`lookAt target "${t.target}" is not an actor or prop id`, n);
			let o = r.look.get(a);
			o || (o = new Ii(null), r.look.set(a, o)), o.push({
				t: t.at,
				v: t.target,
				ease: "step"
			});
			return;
		}
		case "say": {
			let { rig: r } = ea(e, t.actor, n), a = ta(r, "viseme", t.control, n), o;
			if (t.cues) o = t.cues;
			else if (t.lipsync) {
				let e = i.lipsync?.[t.lipsync];
				if (!e) throw new V(`lip sync data "${t.lipsync}" was not provided`, n);
				o = Ki(e);
			} else if (t.text) o = si(t.text, { duration: t.duration });
			else throw new V("say needs one of: cues, lipsync, text", n);
			if (u(t.actor, `controls.${a}`).push(...Ji(o, t.at)), t.audio && d(t.audio, t.at, t.volume ?? 1, n, {
				kind: "speech",
				length: o.length ? o[o.length - 1].end : t.duration
			}), t.bubble) {
				if (!t.text) throw new V("say with `bubble` needs the line's `text`", n);
				let r = t.duration ?? (o.length ? o[o.length - 1].end : 1.5), i = t.bubble === !0 ? void 0 : t.bubble;
				gs(e, {
					at: t.at,
					action: "fx",
					type: "speech",
					actor: t.actor,
					text: t.text,
					duration: r + .5,
					...i ? { style: i } : {}
				}, n);
			}
			return;
		}
		case "grab": {
			ea(e, t.actor, n);
			let i = l.find((e) => e.id === t.prop);
			if (!i) throw new V(`unknown prop "${t.prop}"`, n);
			for (let e of [
				t.anchor,
				...t.also ?? [],
				...(t.fit ?? []).flatMap((e) => "anchor" in e ? [e.anchor] : [])
			]) if (!a.get(t.actor).anchors[e]) throw new V(`unknown anchor "${e}" on actor "${t.actor}"`, n);
			if (t.fit && t.hang) throw new V("a grab cannot both `fit` the prop to the body and `hang` it from the hand", n);
			let o;
			if (t.hang) {
				let e = t.hang.point ?? [0, 0];
				o = {
					point: e,
					length: t.hang.length ?? Fi(i.markup, e),
					damping: t.hang.damping ?? .25,
					limit: t.hang.limit ?? 70,
					gravity: t.hang.gravity ?? r.world?.gravity?.[1] ?? 1800
				};
			}
			i.grabs.push({
				actor: t.actor,
				anchor: t.anchor,
				start: t.at,
				end: Infinity,
				...t.also?.length ? { also: t.also } : {},
				...t.fit ? { fit: t.fit } : {},
				...o ? { hang: o } : {}
			});
			return;
		}
		case "release": {
			let e = l.find((e) => e.id === t.prop), r = e?.grabs.find((e) => e.actor === t.actor && e.end === Infinity && e.start <= t.at);
			if (!e || !r) throw new V(`actor "${t.actor}" is not holding "${t.prop}"`, n);
			r.end = t.at, r.releaseVelocity = t.velocity, t.keep && (r.keep = !0);
			return;
		}
		case "put": {
			let e = l.find((e) => e.id === t.prop);
			if (!e) throw new V(`unknown prop "${t.prop}"`, n);
			if (t.on !== null && !l.some((e) => e.id === t.on)) throw new V(`put: unknown prop "${t.on}". Known props: ${l.map((e) => e.id).join(", ")}`, n);
			if (t.on === t.prop) throw new V("put: a prop cannot rest on itself", n);
			(e.rides ??= []).push({
				t: t.at,
				on: t.on
			}), e.rides.sort((e, t) => e.t - t.t);
			return;
		}
		case "impulse": {
			let e = l.find((e) => e.id === t.prop);
			if (!e) throw new V(`unknown prop "${t.prop}"`, n);
			e.impulses.push({
				at: t.at,
				vector: t.vector
			});
			return;
		}
		default: gs(e, t, n);
	}
}
//#endregion
//#region ../../../../../../private/tmp/pencil-animestudio-source/packages/core/src/pose.ts
function bs(e) {
	let t = e.bones.length, n = e.parts.length;
	return {
		bx: new Float64Array(t),
		by: new Float64Array(t),
		brot: new Float64Array(t),
		bsx: new Float64Array(t).fill(1),
		bsy: new Float64Array(t).fill(1),
		bsq: new Float64Array(t),
		bfs: new Float64Array(t),
		bfk: new Float64Array(t),
		bfw: new Float64Array(t),
		brotMix: new Float64Array(t).fill(1),
		bturn: new Float64Array(t),
		bspread: new Float64Array(t),
		bhang: new Float64Array(t),
		variant: Array(n).fill(void 0),
		opacity: new Float64Array(n).fill(1),
		morph: Array.from({ length: n }, () => ({})),
		ikX: new Float64Array(e.ik.length),
		ikY: new Float64Array(e.ik.length),
		ikMix: Float64Array.from(e.ik.map((e) => e.mix)),
		ikBend: new Float64Array(e.ik.length).fill(1),
		controls: {},
		behaviorMix: new Float64Array(e.behaviors.length).fill(1),
		physicsMix: Float64Array.from(e.physics.map((e) => e.mix)),
		deform: e.deformers.map((e) => Float64Array.from(e.defaults))
	};
}
function xs(e, t, n, r, i) {
	return r === "override" ? _(e, t, n) : i ? Math.max(0, e * _(1, t, n)) : e + t * n;
}
function Ss(e, t) {
	return typeof e == "number" || typeof t == "number" ? typeof e == "number" && typeof t == "number" : typeof e == "string" || typeof t == "string" ? typeof e == "string" && typeof t == "string" && Cs.test(e) && Cs.test(t) : Array.isArray(e) || Array.isArray(t) ? Array.isArray(e) && Array.isArray(t) : typeof e == "object" && typeof t == "object" && e !== null && t !== null;
}
var Cs = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
function ws(e, t, n, r, i = "override") {
	if (!(n === void 0 || r <= 0)) switch (t.kind) {
		case "bone": {
			if (typeof n != "number") return;
			let a = t.index;
			switch (t.prop) {
				case "x":
					e.bx[a] = xs(e.bx[a], n, r, i, !1);
					break;
				case "y":
					e.by[a] = xs(e.by[a], n, r, i, !1);
					break;
				case "rotation":
					e.brot[a] = xs(e.brot[a], n, r, i, !1);
					break;
				case "scaleX":
					e.bsx[a] = xs(e.bsx[a], n, r, i, !0);
					break;
				case "scaleY":
					e.bsy[a] = xs(e.bsy[a], n, r, i, !0);
					break;
				case "squash":
					e.bsq[a] = xs(e.bsq[a], n, r, i, !1);
					break;
				case "rotationMix":
					e.brotMix[a] = xs(e.brotMix[a], n, r, i, !1);
					break;
				case "turn":
					e.bturn[a] = xs(e.bturn[a], n, r, i, !1);
					break;
				case "spread":
					e.bspread[a] = xs(e.bspread[a], n, r, i, !1);
					break;
				case "hang":
					e.bhang[a] = xs(e.bhang[a], n, r, i, !1);
					break;
			}
			return;
		}
		case "part":
			t.prop === "variant" ? typeof n == "string" && r >= .5 && (e.variant[t.index] = n) : typeof n == "number" && (e.opacity[t.index] = xs(e.opacity[t.index], n, r, i, !0));
			return;
		case "morph": {
			if (typeof n != "number") return;
			let a = e.morph[t.index];
			a[t.shape] = xs(a[t.shape] ?? 0, n, r, i, !1);
			return;
		}
		case "ik": {
			if (typeof n != "number") return;
			if (t.prop === "bend") {
				r >= .5 && (e.ikBend[t.index] = n < 0 ? -1 : 1);
				return;
			}
			let a = t.prop === "x" ? e.ikX : t.prop === "y" ? e.ikY : e.ikMix;
			a[t.index] = xs(a[t.index], n, r, i, !1);
			return;
		}
		case "control": {
			let i = e.controls[t.name];
			if (r >= 1 || i == null || n === null || !Ss(i, n)) {
				(r >= .5 || i === void 0) && (e.controls[t.name] = n);
				return;
			}
			e.controls[t.name] = z(i, n, r);
			return;
		}
		case "behavior":
			typeof n == "number" && (e.behaviorMix[t.index] = xs(e.behaviorMix[t.index], n, r, i, !1));
			return;
		case "physics":
			typeof n == "number" && (e.physicsMix[t.index] = xs(e.physicsMix[t.index], n, r, i, !1));
			return;
		case "deformer": {
			if (typeof n != "number") return;
			let a = e.deform[t.index];
			a[t.slot] = xs(a[t.slot], n, r, i, !1);
			return;
		}
	}
}
var Ts = /* @__PURE__ */ new WeakMap();
function Es(e) {
	let t = Ts.get(e);
	if (t === void 0) {
		let n = e.map((e) => e.v).filter((e) => typeof e == "number");
		t = n.length ? (Math.min(...n) + Math.max(...n)) / 2 : 0, Ts.set(e, t);
	}
	return t;
}
var Ds = s("sineInOut"), Os = Math.LN2 / .05, ks = 1 / 60;
function As(e, t) {
	if (t < e.start || t > e.end) return 0;
	let n = e.fadeIn > 0 ? v((t - e.start) / e.fadeIn, 0, 1) : 1, r = e.fadeOut > 0 && Number.isFinite(e.end) ? v((e.end - t) / e.fadeOut, 0, 1) : 1;
	return e.weight * Ds(Math.min(n, r));
}
function js(e, t, n) {
	let r = e.easeSpan ?? e.end - e.start, i = e.ease !== void 0 && r > 0 && Number.isFinite(r) ? s(e.ease)(v((n - e.start) / r, 0, 1)) * r : n - e.start, a = Math.max(0, i * e.speed + (e.offset ?? 0));
	return e.loop ? a % t : Math.min(a, t);
}
function Ms(e, t, n = []) {
	let r = [];
	for (let i of e.bones) {
		let e = i.index, a = Ar(i, t.bx[e], t.by[e], t.brot[e], t.bsx[e], t.bsy[e], 0), o = i.parent >= 0 ? n[i.parent] : void 0, s = i.parent >= 0 ? r[i.parent] : void 0, c = jr(i, s, a, i.rotation + t.brot[e]);
		if (o && o !== s) {
			let e = p(o, [a[4], a[5]]);
			c = [
				c[0],
				c[1],
				c[2],
				c[3],
				e[0],
				e[1]
			];
		}
		r[e] = c;
		let l = 1 + Math.max(-.9, t.bsq[e]), d = 1 + Math.max(-.9, t.bfs[e]), f = t.bfk[e], m = 1 + Math.max(-.9, t.bfw[e]);
		n[e] = l === 1 && d === 1 && f === 0 && m === 1 ? c : u(c, [
			l * d,
			0,
			f,
			m / l,
			0,
			0
		]);
	}
	return n;
}
var Ns = 95, Ps = 10;
function Fs(e, t, n) {
	let r = !1, i = (t) => {
		let r = [1, 0];
		if (t.length <= 0 && t.parent >= 0) {
			let n = e.bones[t.parent].setupWorld;
			r = [t.setupWorldInv[0] * n[0] + t.setupWorldInv[2] * n[1], t.setupWorldInv[1] * n[0] + t.setupWorldInv[3] * n[1]];
		}
		let i = n[t.index], a = 90 - Math.atan2(i[1] * r[0] + i[3] * r[1], i[0] * r[0] + i[2] * r[1]) * 180 / Math.PI;
		return a - 360 * Math.round(a / 360);
	};
	for (let a of e.bones) {
		let o = v(t.bhang[a.index], 0, 1);
		if (o <= 0) continue;
		let s = i(a), c = v((180 - Math.abs(s)) / Ps, 0, 1), l = v(s, -95, Ns) * o * c * c * (3 - 2 * c);
		if (Math.abs(l) < 1e-6) continue;
		let u = t.brot[a.index];
		t.brot[a.index] = u + l, Ms(e, t, n), Math.abs(i(a)) > Math.abs(s) && (t.brot[a.index] = u - l, Ms(e, t, n)), r = !0;
	}
	return r;
}
function Is(e, t, n, r, i) {
	let a = e.bones[r].parent, o = a >= 0 && n[a][0] * n[a][3] - n[a][1] * n[a][2] < 0 ? -1 : 1;
	t.brot[r] += i * o;
}
var Ls = (e) => [e[4], e[5]], Rs = (e, t, n) => p(t[n], [e.bones[n].length, 0]);
function zs(e, t, n, r, i, a, o, s) {
	let l = Ls(n[r]), u = Ls(n[i]), d = Rs(e, n, i), f = w(l, u), p = w(u, d);
	if (f < 1e-6 || p < 1e-6) return;
	let m = v(w(l, a), Math.abs(f - p) + 1e-4, f + p - 1e-4), h = b(x(a, l)), g = v((f * f + m * m - p * p) / (2 * f * m), -1, 1);
	Is(e, t, n, r, y(h - Math.acos(g) / c * o - b(x(u, l))) * s), Ms(e, t, n);
	let _ = Ls(n[i]);
	Is(e, t, n, i, y(b(x(a, _)) - b(x(Rs(e, n, i), _))) * s), Ms(e, t, n);
}
function Bs(e, t, n, r, i, a, o, s, l) {
	let u = Ls(n[r]), d = Ls(n[i]), f = Ls(n[a]), p = Rs(e, n, a), m = [d[0] - u[0] + p[0] - f[0], d[1] - u[1] + p[1] - f[1]], h = Math.hypot(m[0], m[1]), g = w(d, f);
	if (h < 1e-6 || g < 1e-6) return;
	let _ = s * y(b(x(d, u)) - b(m)), S = s * y(b(x(p, f)) - b(m)), C = (e) => Math.sqrt(Math.max(0, h * h + g * g + 2 * h * g * Math.cos(e * c))), T = Math.min(h + g - 1e-4, C(Math.max(0, _, S) + 6)), E = Math.max(Math.abs(h - g) + 1e-4, C(174 + Math.min(0, _, S))), D = v(w(u, o), Math.min(E, T), T), O = b(x(o, u)), k = O - s * (Math.acos(v((h * h + D * D - g * g) / (2 * h * D), -1, 1)) / c), A = O + s * (Math.acos(v((g * g + D * D - h * h) / (2 * g * D), -1, 1)) / c), j = y(k - b(m)) * l, M = y(A - b(x(f, d)) - j / (l || 1)) * l;
	Is(e, t, n, r, j), Is(e, t, n, i, M), Is(e, t, n, a, -M), Ms(e, t, n);
}
function Vs(e, t, n, r, i, a) {
	let o = Ls(t[n]), s = Ls(t[r]), l = w(o, s), u = w(s, Rs(e, t, r));
	if (l < 1e-6 || u < 1e-6) return 1;
	let d = v(w(o, i), Math.abs(l - u) + 1e-4, l + u - 1e-4), f = b(x(i, o)), p = Math.acos(v((l * l + d * d - u * u) / (2 * l * d), -1, 1)) / c, m = (e) => {
		let t = (f - e * p) * c, n = x([o[0] + Math.cos(t) * l, o[1] + Math.sin(t) * l], i), r = Math.hypot(n[0], n[1]) || 1;
		return (n[0] * a[0] + n[1] * a[1]) / r;
	};
	return m(1) >= m(-1) ? 1 : -1;
}
function Hs(e, t, n, r, i, a) {
	let o = r.length, s = r.map((e) => Ls(n[e]));
	s.push(Rs(e, n, r[o - 1]));
	let c = s.slice(1).map((e, t) => w(e, s[t])), l = c.reduce((e, t) => e + t, 0), u = s[0];
	if (w(u, i) >= l) for (let e = 0; e < o; e++) {
		let t = x(i, s[e]), n = Math.hypot(t[0], t[1]) || 1;
		s[e + 1] = [s[e][0] + t[0] / n * c[e], s[e][1] + t[1] / n * c[e]];
	}
	else for (let e = 0; e < 12; e++) {
		s[o] = i;
		for (let e = o - 1; e >= 0; e--) {
			let t = x(s[e], s[e + 1]), n = Math.hypot(t[0], t[1]) || 1;
			s[e] = [s[e + 1][0] + t[0] / n * c[e], s[e + 1][1] + t[1] / n * c[e]];
		}
		s[0] = u;
		for (let e = 0; e < o; e++) {
			let t = x(s[e + 1], s[e]), n = Math.hypot(t[0], t[1]) || 1;
			s[e + 1] = [s[e][0] + t[0] / n * c[e], s[e][1] + t[1] / n * c[e]];
		}
		if (w(s[o], i) < .01) break;
	}
	for (let i = 0; i < o; i++) {
		let c = r[i], l = Ls(n[c]), u = i < o - 1 ? Ls(n[r[i + 1]]) : Rs(e, n, c);
		Is(e, t, n, c, y(b(x(s[i + 1], l)) - b(x(u, l))) * a), Ms(e, t, n);
	}
}
function Us(e, t) {
	return ((typeof e == "string" ? D(e) : e) ^ D(t)) >>> 0;
}
function Ws(e, t, n, r) {
	let i = O(e), a = _(t[0], t[1], i()) * .5;
	for (; a <= r;) {
		if (r < a + n) return !0;
		a += Math.max(.001, n + _(t[0], t[1], i()));
	}
	return !1;
}
function Gs(e) {
	return e.kind === "bone" || e.kind === "morph" || e.kind === "ik" && e.prop !== "mix" || e.kind === "part" && e.prop === "opacity" || e.kind === "deformer" && e.slot !== 0;
}
function Ks(e, t, n) {
	let r = bs(e), i = t.time, a = typeof t.seed == "string" ? D(t.seed) : t.seed ?? 0, o = (t.clips ?? []).map((e, t) => ({
		inst: e,
		order: t,
		w: As(e, i)
	})).filter((t) => t.w > 0 && e.clips[t.inst.clip]).sort((e, t) => e.inst.layer - t.inst.layer || e.inst.start - t.inst.start || e.order - t.order);
	for (let { inst: t, w: n } of o) {
		let a = e.clips[t.clip], o = t.stride ?? 1, s = (e, n) => {
			let r = se(n.track, js(t, a.duration, e));
			if (o !== 1 && n.ref.kind === "ik" && n.ref.prop === "x" && typeof r == "number") {
				let e = Es(n.track);
				r = e + (r - e) * o;
			}
			return r;
		}, c = Number.isFinite(t.end) && t.fadeOut > 0 && !(a.stride > 0) ? Math.max(t.start, t.end - t.fadeOut) : Infinity;
		c < Infinity && (c < t.start + ks || !t.loop && js(t, a.duration, t.end) >= a.duration - .001) && (c = Infinity);
		let l = i > c, u = l ? (1 - Math.exp(-Os * (i - c))) / Os : 0;
		for (let e of a.tracks) {
			let a = s(l ? c : i, e);
			if (l && typeof a == "number") {
				let t = s(c - ks, e);
				typeof t == "number" && (a += (a - t) / ks * u);
			}
			ws(r, e.ref, a, n, t.blend);
		}
	}
	let s = /* @__PURE__ */ new Set();
	for (let e of t.tracks ?? []) {
		if (e.ref.kind !== "bone" || e.ref.prop !== "clipMix") continue;
		let t = se(e.track, i);
		if (typeof t != "number" || t >= 1) continue;
		let n = Math.max(0, t), a = e.ref.index;
		r.bx[a] *= n, r.by[a] *= n, r.brot[a] *= n, r.bsq[a] *= n, r.bturn[a] *= n, r.bspread[a] *= n, r.bhang[a] *= n, r.bsx[a] = 1 + (r.bsx[a] - 1) * n, r.bsy[a] = 1 + (r.bsy[a] - 1) * n;
	}
	for (let e of t.tracks ?? []) {
		if (e.ref.kind === "bone" && e.ref.prop === "clipMix") continue;
		let t = se(e.track, i);
		ws(r, e.ref, t, 1, Gs(e.ref) ? "additive" : "override"), e.ref.kind === "part" && e.ref.prop === "variant" && typeof t == "string" && s.add(e.ref.index);
	}
	for (let [n, i] of Object.entries(t.controls ?? {})) n in e.controls && (r.controls[n] = i);
	for (let t of Object.values(e.controls)) {
		let n = r.controls[t.name];
		if (n != null) {
			if (t.type === "pose") {
				let e = typeof n == "string" ? { [n]: 1 } : typeof n == "object" && !Array.isArray(n) ? n : {}, i = {};
				for (let [n, a] of Object.entries(e)) {
					let e = t.poses[n];
					if (!(!e || a <= 0)) for (let { ref: n, value: o } of e) if (typeof o == "number") ws(r, n, o, a, t.override ? "override" : "additive");
					else if (n.kind === "part" && typeof o == "string") {
						let e = String(n.index);
						(i[e] ?? 0) < a && a >= .5 && !s.has(n.index) && (i[e] = a, r.variant[n.index] = o);
					} else ws(r, n, o, a, "override");
				}
			} else if (t.type === "viseme") {
				let i = typeof n == "string" ? { [n]: 1 } : typeof n == "object" && !Array.isArray(n) ? n : {};
				for (let n of t.parts) {
					let a = e.parts[n];
					if (a.type === "switch") {
						let e = "", o = 0;
						for (let [t, n] of Object.entries(i)) n > o && ([e, o] = [t, n]);
						let s = e ? Lr(t, a, e) : void 0;
						s !== void 0 && (r.variant[n] = s);
					} else if (a.type === "morph") {
						let e = r.morph[n];
						for (let [n, r] of Object.entries(i)) {
							let i = Lr(t, a, n);
							i !== void 0 && r > 0 && (e[i] = (e[i] ?? 0) + r);
						}
					}
				}
			}
		}
	}
	for (let [n, i] of Object.entries(t.variants ?? {})) {
		let t = e.partIndex.get(n), a = t === void 0 ? void 0 : e.parts[t];
		a?.type === "switch" && i in a.variants && (r.variant[t] = i);
	}
	let c = i + (t.clock ?? 0);
	e.behaviors.forEach((t, n) => {
		let i = r.behaviorMix[n];
		if (i <= 0) return;
		let o = Us(a, t.id);
		if (t.type === "blink") {
			let n = e.parts[t.part];
			(r.variant[t.part] ?? (n.type === "switch" ? n.default : void 0)) === t.open && i >= .5 && Ws(o, t.interval, t.duration, c) && (r.variant[t.part] = t.closed);
		} else if (t.type === "breathe") r.bsq[t.bone] += t.amount * Math.sin(2 * Math.PI * c / t.period) * i;
		else if (t.type === "sway") {
			let e = o % 1e3 / 1e3;
			r.brot[t.bone] += t.angle * i * (.7 * Math.sin(2 * Math.PI * (c / t.period + e)) + .3 * k(o, c / t.period * 2));
		}
	});
	for (let t of e.bones) r.brotMix[t.index] !== 1 && (r.brot[t.index] *= v(r.brotMix[t.index], 0, 1)), t.limits && (r.brot[t.index] = v(r.brot[t.index], t.limits[0], t.limits[1]));
	let l = Ms(e, r), u;
	if (e.rig3d) {
		let n;
		for (let { inst: t, w: r } of o) {
			let i = e.clips[t.clip];
			i.clear || e.rig3d.clear.forEach((t, a) => {
				i.tracks.some((n) => {
					if (n.ref.kind !== "bone") return !1;
					if (n.ref.index === t.upper) return !0;
					for (let r = n.ref.index; r >= 0; r = e.bones[r].parent) if (r === t.lower) return !0;
					return !1;
				}) && ((n ??= e.rig3d.clear.map(() => 0))[a] = Math.max(n[a], v(r, 0, 1)));
			});
		}
		t.faceFree?.some((e) => e > 0) && (n = e.rig3d.clear.map((e, r) => Math.max(n?.[r] ?? 0, v(t.faceFree[r] ?? 0, 0, 1)))), u = ut(e, e.rig3d, r, l, t.ikTarget, t.ikOffset, n, t.face), Ms(e, r, l);
	}
	Fs(e, r, l), e.ik.forEach((n, i) => {
		if (u?.sideIk.includes(i) || u?.ik3d.includes(i)) return;
		let a = t.ikTarget?.[n.id], o = a ? v(a.weight, 0, 1) : 0, s = Math.max(v(r.ikMix[i], 0, 1), o);
		if (s <= 0) return;
		let c = t.ikOffset?.[n.id], d = [n.restTarget[0] + r.ikX[i] + (c?.[0] ?? 0), n.restTarget[1] + r.ikY[i] + (c?.[1] ?? 0)];
		a && (d = [d[0] + (a.point[0] - d[0]) * o, d[1] + (a.point[1] - d[1]) * o]);
		let f = r.ikBend[i] < 0 ? -n.bend : n.bend;
		if (a?.from && n.bones.length === 2) {
			let [t, i] = n.bones, o = w(Ls(l[i]), Rs(e, l, i)), s = [d[0] + a.from[0] * o * .92, d[1] + a.from[1] * o * .92], c = e.bones[t].length || w(Ls(l[t]), Ls(l[i]));
			r.bsq[t] = v(w(Ls(l[t]), s) / c - 1, -.7, 0), Ms(e, r, l), f = Vs(e, l, t, i, d, a.from);
		}
		n.zigzag ? Bs(e, r, l, n.bones[0], n.bones[1], n.bones[2], d, f, s) : n.bones.length === 2 ? zs(e, r, l, n.bones[0], n.bones[1], d, f, s) : Hs(e, r, l, n.bones, d, s);
	});
	for (let i of Object.values(e.controls)) {
		if (i.type !== "aim") continue;
		let a = null, o = 1, s = t.aim?.[i.name];
		if (s !== void 0) {
			if (s === null) continue;
			a = s.point, o = s.weight;
		} else {
			let e = r.controls[i.name];
			if (e == null) continue;
			a = Array.isArray(e) ? e : n ? n(e) : null;
		}
		if (!(!a || o <= 0)) for (let t of i.targets) {
			let n = l[t.bone], i = Ls(n);
			if (t.mode === "rotate") {
				let s = h(n) + t.forward, c = y(b(x(a, i)) - s);
				c = v(c, -t.maxAngle, t.maxAngle) * t.weight * o * v(r.brotMix[t.bone], 0, 1), Is(e, r, l, t.bone, c);
			} else {
				let n = x(a, i), s = Math.hypot(n[0], n[1]);
				if (s < 1e-6) continue;
				let c = Math.min(t.radius, s) * t.weight * o, u = [n[0] / s * c, n[1] / s * c], f = e.bones[t.bone].parent, p = f >= 0 ? m(d(l[f]), u) : u;
				r.bx[t.bone] += p[0], r.by[t.bone] += p[1];
			}
			Ms(e, r, l);
		}
	}
	let f = {
		state: r,
		world: l,
		...u ? {
			drawOrder: Pt(e, e.rig3d, u),
			frame3d: u
		} : {}
	};
	return Tr(e, f) && Ms(e, r, l), f;
}
function qs(e, t, n) {
	if (!n) return;
	let { state: r, world: i } = t;
	e.physics.forEach((t, a) => {
		let o = n.values[a], s = v(r.physicsMix[a], 0, 1);
		if (t.type === "spring" && s > 0) for (let n = 0; n < e.ik.length; n++) r.ikMix[n] > 0 && e.ik[n].bones.some((e) => t.bones.includes(e)) && (s *= 1 - v(r.ikMix[n], 0, 1));
		!o || s <= 0 || (t.type === "spring" ? t.bones.forEach((t, n) => {
			r.brot[t] += o[n] * s, Ms(e, r, i);
		}) : (r.bx[t.bone] += o[0] * s, r.by[t.bone] += o[1] * s, r.bsq[t.bone] += o[2] * s, Ms(e, r, i)));
	}), Tr(e, t) && Ms(e, r, i);
}
function Js(e, t, n) {
	let r = e.parts[n];
	if (r.type === "switch") return t.variant[n] ?? r.default;
}
//#endregion
//#region ../../../../../../private/tmp/pencil-animestudio-source/packages/core/src/physics.ts
var Ys = Math.PI * 2;
function Xs(e, t, n, r, i, a) {
	for (let o = 0; o < 2; o++) {
		let s = n * n * (t[o] - e.p[o]) - 2 * r * n * e.v[o] + i[o];
		e.v[o] += s * a, e.p[o] += e.v[o] * a;
	}
}
var Zs = (e) => [e[4], e[5]];
function Qs(e, t) {
	let n = t.rate ?? 120, r = 1 / n, i = Math.ceil(t.duration * n) + 1, a = [], o = [];
	if (e.physics.length === 0) return {
		rate: n,
		samples: a
	};
	let s = e.physics.map(() => null), c = 0;
	for (let n = 0; n < i; n++) {
		let i = n * r, l = t.poseAt(i), u = t.placementAt(i), f = d(u), h = Math.sign(u[0] * u[3] - u[1] * u[2]);
		c !== 0 && h !== c && (s.fill(null), o.push(n)), c = h;
		let { state: g, world: S } = l, C = [];
		e.physics.forEach((t, n) => {
			let i = Ys * _(.5, 5, t.stiffness * t.stiffness), a = _(.04, 1, t.damping);
			if (t.type === "spring") {
				let o = t.bones, c = o.map((t, n) => n < o.length - 1 ? p(u, Zs(S[o[n + 1]])) : p(u, p(S[t], [e.bones[t].length, 0]))), l = p(u, Zs(S[o[0]])), d = s[n];
				d || (d = c.map((e) => ({
					p: [e[0], e[1]],
					v: [0, 0]
				})), s[n] = d);
				let m = d.map((e) => [e.p[0], e.p[1]]);
				d.forEach((n, s) => {
					let l = i / Math.sqrt(e.bones[o[s]].mass);
					Xs(n, c[s], l, a, t.gravity, r), n.p = [_(c[s][0], n.p[0], t.inertia), _(c[s][1], n.p[1], t.inertia)];
				});
				let h = l;
				d.forEach((e, t) => {
					let n = t === 0 ? l : c[t - 1], i = Math.hypot(c[t][0] - n[0], c[t][1] - n[1]), a = x(e.p, h), o = Math.hypot(a[0], a[1]) || 1;
					e.p = [h[0] + a[0] / o * i, h[1] + a[1] / o * i], e.v = [(e.p[0] - m[t][0]) / r, (e.p[1] - m[t][1]) / r], h = e.p;
				});
				let v = [];
				o.forEach((t, n) => {
					let r = Zs(S[t]), i = n < o.length - 1 ? Zs(S[o[n + 1]]) : p(S[t], [e.bones[t].length, 0]), a = p(f, d[n].p), s = e.bones[t].parent, c = s >= 0 && S[s][0] * S[s][3] - S[s][1] * S[s][2] < 0 ? -1 : 1, l = y(b(x(a, r)) - b(x(i, r))) * c;
					g.brot[t] += l, Ms(e, g, S), v.push(l);
				}), C.push(v);
			} else {
				let o = p(u, Zs(S[t.bone])), c = s[n];
				c || (c = [{
					p: [o[0], o[1]],
					v: [0, 0]
				}], s[n] = c);
				let l = c[0];
				Xs(l, o, i / Math.sqrt(e.bones[t.bone].mass), a, [0, 0], r);
				let h = m(f, x(l.p, o)), _ = e.bones[t.bone].parent, y = _ >= 0 ? m(d(S[_]), h) : h, b = y[0] * t.translate, w = y[1] * t.translate, T = S[t.bone], E = Math.hypot(T[0], T[1]) || 1, D = v((h[0] * T[0] + h[1] * T[1]) / E / 40, -.6, .6) * t.squash;
				g.bx[t.bone] += b, g.by[t.bone] += w, g.bsq[t.bone] += D, Ms(e, g, S), C.push([
					b,
					w,
					D
				]);
			}
		}), a.push({ values: C });
	}
	return {
		rate: n,
		samples: a,
		resets: o
	};
}
function $s(e, t) {
	if (!e || e.samples.length === 0) return;
	let n = v(t * e.rate, 0, e.samples.length - 1), r = Math.floor(n), i = n - r, a = e.samples[r], o = e.samples[Math.min(r + 1, e.samples.length - 1)];
	return i === 0 || a === o ? a : e.resets?.includes(r + 1) ? i < .5 ? a : o : { values: a.values.map((e, t) => e.map((e, n) => _(e, o.values[t][n], i))) };
}
var ec = 1800;
function tc(e) {
	let t = e.rate ?? 120, n = 1 / t, r = Math.max(1, Math.ceil(e.duration * t) + 1), i = (t) => e.start + t * n, a = [], o = [];
	for (let t = 0; t <= r; t++) a.push(e.pivotAt(i(t))), o.push(e.mirroredAt(i(t)));
	let s = _(.04, 1, v(e.damping, 0, 1)), c = v(e.limit, 0, 180) * Math.PI / 180, l = e.gravity, u = [], d = [], f = 0, p = 0, m = 0, h = 0;
	for (let g = 0; g < r; g++) {
		if (g > 0 && o[g] !== o[g - 1] && (f = 0, p = 0, m = g, d.push(g)), h < g || g === m) for (h = g; h < r && o[h + 1] === o[g];) h++;
		u.push(f * 180 / Math.PI);
		let _ = 0, y = 0;
		if (h - m >= 2) {
			let e = v(g, m + 1, h - 1), [n, r, i] = [
				a[e - 1],
				a[e],
				a[e + 1]
			];
			_ = (i[0] - 2 * r[0] + n[0]) * t * t, y = (i[1] - 2 * r[1] + n[1]) * t * t;
		}
		let b = Math.max(1, e.lengthAt(i(g))), x = Math.sqrt((l > 0 ? l : ec) / b), S = -(l - y) / b * Math.sin(f) - _ / b * Math.cos(f) - 2 * s * x * p;
		p += S * n, f += p * n, f > c ? (f = c, p = Math.min(p, 0)) : f < -c && (f = -c, p = Math.max(p, 0));
	}
	return {
		start: e.start,
		rate: t,
		angles: u,
		resets: d
	};
}
function nc(e, t) {
	if (!e || e.angles.length === 0) return 0;
	let n = v((t - e.start) * e.rate, 0, e.angles.length - 1), r = Math.floor(n), i = n - r, a = e.angles[r];
	if (i === 0 || r + 1 >= e.angles.length) return a;
	let o = e.angles[r + 1];
	return e.resets.includes(r + 1) ? i < .5 ? a : o : _(a, o, i);
}
var rc = .12, ic = .97, ac = .2;
function oc(e) {
	let t = e.rig.anchors, n = t.top ?? t.head;
	if (n) return Math.max(20, Math.abs(n.at[1]));
	let r = 0;
	for (let t of e.rig.bones) r = Math.min(r, t.setupWorld[5], p(t.setupWorld, [t.length, 0])[1]);
	return Math.max(20, -r);
}
function sc(e, t) {
	return /^(foot|hand|leg|arm|paw)/i.test(t.id) || t.bones.some((t) => /^(leg|arm|shin)/i.test(e.rig.bones[t].id));
}
function cc(e) {
	let t = oc(e), n = e.rig.ik.filter((t) => sc(e, t));
	return {
		legs: n.filter((e) => e.restTarget[1] >= -.1 * t),
		arms: n.filter((e) => e.restTarget[1] < -.15 * t),
		height: t
	};
}
function lc(e, t) {
	let n = t.bones[t.bones.length - 1], r = e.rig.bones.find((e) => e.parent === n && e.length > 0 && Math.abs(e.setupWorld[0]) > Math.abs(e.setupWorld[1]));
	return r ? {
		bone: r.index,
		at: [.7 * r.length, 0]
	} : {
		bone: n,
		at: [e.rig.bones[n].length, 0]
	};
}
function uc(e, t, n) {
	let { legs: r, height: i } = cc(e);
	if (!r.length) return;
	let a = r.map((t) => t.bones.reduce((t, n) => t + e.rig.bones[n].length, 0)), o = r.map((t) => lc(e, t)), s = [];
	for (let i = 0; i < t; i++) {
		let t = i / 60, c = n(t), l = c.placement, u = l[0], d = fc(e, t), f = {
			valid: c.opacity >= .05 && Math.abs(c.rotation) <= 3 && !d && Math.abs(u) > 1e-6,
			side: Math.sign(l[0] * l[3] - l[1] * l[2]),
			sx: u,
			x: [],
			y: [],
			standing: [],
			held: [],
			lo: [],
			hi: []
		}, m = c.pose.frame3d?.yaw, h = m === void 0 ? 1 : Math.abs(Math.sin(m));
		r.forEach((n, r) => {
			let i = n.bones[n.bones.length - 1], s = p(c.pose.world[i], [e.rig.bones[i].length, 0]), u = c.pose.world[n.bones[0]], d = Math.max(1, n.restTarget[1] - e.rig.bones[n.bones[0]].setupWorld[5]), m = p(c.pose.world[o[r].bone], o[r].at);
			f.x.push(p(l, m)[0]), f.y.push(m[1] - (c.ground?.[n.id]?.[1] ?? 0)), f.standing.push(s[1] - u[5] > .75 * d), f.held.push(pc(e, n.id, t));
			let g = s[1] - u[5], _ = ic * a[r] * Math.hypot(u[0], u[1]), v = Math.sqrt(Math.max(0, _ * _ - g * g)) * h, y = s[0] - u[4];
			f.lo.push(Math.min(0, -v - y)), f.hi.push(Math.max(0, v - y));
		}), s.push(f);
	}
	let c = {}, l = ac * i, u = Math.max(.3, .002 * i), d = Math.max(1, Math.round(rc * 60));
	return r.forEach((n, r) => {
		let i = new Float64Array(t), a = e.rig.bones[o[r].bone], f = p(a.setupWorld, o[r].at)[1], m, h = 0, g = 0, _ = 0, v = 0, y = !1;
		for (let e = 0; e < t; e++) {
			let t = s[e], n = t.valid && t.standing[r] && !t.held[r];
			n && (f = Math.max(f, t.y[r]));
			let a = n && t.y[r] >= f - u;
			if (a && m !== void 0 && t.side !== h && (m = void 0), a) {
				m === void 0 && (m = t.x[r] + (_ > 0 ? g * t.sx : 0), h = t.side, _ = 0);
				let n = (m - t.x[r]) / t.sx, a = Math.min(t.hi[r], Math.max(t.lo[r], l * Math.tanh(n / l)));
				i[e] = a, g = a;
			} else if (m !== void 0 && (m = void 0, _ = d, v = g), _ > 0) {
				let t = 1 - (_ - 1) / d, n = 1 - t * t * (3 - 2 * t);
				i[e] = v * n, g = i[e], _--;
			} else g = 0;
			i[e] !== 0 && (y = !0);
		}
		y && (c[n.id] = i);
	}), {
		rate: 60,
		legs: c
	};
}
function dc(e, t) {
	if (!e) return;
	let n;
	for (let [r, i] of Object.entries(e.legs)) {
		let a = t * e.rate, o = Math.floor(a);
		if (o < 0 || o >= i.length) continue;
		let s = a - o, c = o + 1 < i.length ? i[o] + (i[o + 1] - i[o]) * s : i[o];
		c !== 0 && ((n ??= {})[r] = c);
	}
	return n;
}
function fc(e, t) {
	let n = null;
	for (let r of e.mounts ?? []) r.t <= t && (n = r.on);
	return n !== null;
}
function pc(e, t, n) {
	let r = null, i = null;
	for (let a of e.reach?.[t] ?? []) {
		if (a.t > n) break;
		r = a.target === null && n < a.t + a.blend ? i : a.target, i = a.target;
	}
	return r !== null;
}
//#endregion
//#region ../../../../../../private/tmp/pencil-animestudio-source/packages/core/src/camera.ts
function mc(e, t, n, r, i) {
	if (!(r > 0)) return [t, 0];
	let a = 2 / r, o = a * i, s = 1 / (1 + o + .48 * o * o + .235 * o * o * o), c = e - t, l = (n + a * c) * i;
	return [t + (c + l) * s, (n - a * l) * s];
}
function hc(e, t, n) {
	let r = Math.max(1, Math.ceil((t - e.start) * _c) + 1), i = new Float64Array(r * 3), a = 1 / _c, o = null, s = {
		x: 0,
		y: 0,
		z: 0
	}, c = Math.max(1, Math.round(e.lag * _c)), l = [];
	for (let t = 0; t < r; t++) {
		let r = n(e.start + t * a);
		if (l.push(r), r) {
			let n = t >= c ? l[t - c] : null, i = t >= 2 * c ? l[t - 2 * c] : null, u = (e, t, n) => {
				let r = e - t, i = t - n;
				return r * i > 0 ? Math.sign(r) * Math.min(Math.abs(r), Math.abs(i)) : 0;
			}, d = e.lag / (c * a), f = {
				x: r.x + (n && i ? u(r.x, n.x, i.x) * d : 0),
				y: r.y + (n && i ? u(r.y, n.y, i.y) * d : 0),
				z: Math.log(r.zoom)
			};
			if (!o) o = f;
			else {
				let [t, n] = mc(o.x, f.x, s.x, e.lag, a), [r, i] = mc(o.y, f.y, s.y, e.lag, a), [c, l] = mc(o.z, f.z, s.z, e.lag, a);
				o = {
					x: t,
					y: r,
					z: c
				}, s = {
					x: n,
					y: i,
					z: l
				};
			}
		}
		i[t * 3] = o?.x ?? NaN, i[t * 3 + 1] = o?.y ?? NaN, i[t * 3 + 2] = o ? Math.exp(o.z) : NaN;
	}
	return i;
}
function gc(e, t, n) {
	let r = e.length / 3, i = v((n - t) * _c, 0, r - 1), a = Math.floor(i), o = Math.min(r - 1, a + 1), s = i - a, c = _(e[a * 3], e[o * 3], s);
	return Number.isNaN(c) ? null : {
		x: c,
		y: _(e[a * 3 + 1], e[o * 3 + 1], s),
		zoom: _(e[a * 3 + 2], e[o * 3 + 2], s)
	};
}
var _c = 60;
function vc(e, t, n) {
	let r = Math.min(t, Number.isFinite(e.end) ? e.end + e.blend : t), i = Math.max(1, Math.ceil((r - e.start) * _c) + 1), a = new Float64Array(i * 2), o = 1 / _c, s = (t) => {
		let r = n(t), i = n(Math.max(0, t - o)), a = (r[0] - i[0]) / o, s = (r[1] - i[1]) / o;
		return [r[0] + e.offset[0] + a * e.lookAhead, r[1] + e.offset[1] + s * e.lookAhead];
	}, c = s(e.start), l = [0, 0];
	for (let t = 0; t < i; t++) {
		let n = s(e.start + t * o), r = [c[0], c[1]];
		for (let t of [0, 1]) {
			let i = n[t] - c[t], a = e.deadZone[t];
			Math.abs(i) > a && (r[t] = n[t] - Math.sign(i) * a);
		}
		let [i, u] = mc(c[0], r[0], l[0], e.lag, o), [d, f] = mc(c[1], r[1], l[1], e.lag, o);
		c = [i, d], l[0] = u, l[1] = f, a[t * 2] = c[0], a[t * 2 + 1] = c[1];
	}
	return a;
}
function yc(e, t, n) {
	let r = e.length / 2, i = v((n - t) * _c, 0, r - 1), a = Math.floor(i), o = Math.min(r - 1, a + 1), s = i - a;
	return [_(e[a * 2], e[o * 2], s), _(e[a * 2 + 1], e[o * 2 + 1], s)];
}
function bc(e, t, n, r) {
	if (r < e) return 0;
	let i = n > 0 ? v((r - e) / n, 0, 1) : 1, a = Number.isFinite(t) ? n > 0 ? 1 - v((r - t) / n, 0, 1) : +(r < t) : 1;
	return s("sineInOut")(Math.min(i, a));
}
var xc = /* @__PURE__ */ new WeakMap();
function Sc(e) {
	let t = xc.get(e);
	if (!t) {
		let n = Infinity, r = Infinity, i = -Infinity, a = -Infinity;
		for (let t of e.bones) for (let e of [p(t.setupWorld, [0, 0]), p(t.setupWorld, [t.length, 0])]) n = Math.min(n, e[0]), r = Math.min(r, e[1]), i = Math.max(i, e[0]), a = Math.max(a, e[1]);
		t = [
			n - 30,
			Math.min(r - 30, -30),
			i + 30,
			Math.max(a, 0) + 30 / 3
		], xc.set(e, t);
	}
	return t;
}
function Cc(e, t, n, r, i, a) {
	let o = Math.max(1, e[2] - e[0] + r * 2), s = Math.max(1, e[3] - e[1] + r * 2), c = v(Math.min(t / o, n / s), i, a);
	return {
		x: (e[0] + e[2]) / 2,
		y: (e[1] + e[3]) / 2,
		zoom: c
	};
}
function wc(e, t) {
	if (e.length === 1) return e[0];
	let n = Yn(e, 1, 24), r = [0];
	for (let e = 1; e < n.length; e++) r.push(r[e - 1] + Math.hypot(n[e][0] - n[e - 1][0], n[e][1] - n[e - 1][1]));
	let i = v(t, 0, 1) * r[r.length - 1], a = 1;
	for (; a < r.length - 1 && r[a] < i;) a++;
	let o = r[a] - r[a - 1] || 1, s = (i - r[a - 1]) / o;
	return [_(n[a - 1][0], n[a][0], s), _(n[a - 1][1], n[a][1], s)];
}
function Tc(e, t) {
	if (!(e.duration > 0)) return 1;
	let n = (t - e.start) / e.duration;
	if (n < 0 || n > 1) return 1;
	let r = .18, i = n < r ? s("easeOut")(n / r) : Math.exp(-(n - r) * 5) * Math.cos((n - r) * 9);
	return 1 + e.amount * i;
}
function Ec(e, t, n = 7) {
	if (e <= 0) return {
		x: 0,
		y: 0,
		rotation: 0
	};
	let r = (e, r) => k(n + e, t * r) * .7 + k(n + e + 101, t * r * 2.3) * .3;
	return {
		x: r(1, .6) * e,
		y: r(2, .5) * e * .7,
		rotation: r(3, .4) * e * .04
	};
}
function Dc(e, t, n, r) {
	if (!t) return;
	let i = n / 2 / e.zoom, a = r / 2 / e.zoom;
	e.x = t.maxX - t.minX < i * 2 ? (t.minX + t.maxX) / 2 : v(e.x, t.minX + i, t.maxX - i), e.y = t.maxY - t.minY < a * 2 ? (t.minY + t.maxY) / 2 : v(e.y, t.minY + a, t.maxY - a);
}
function Oc(e, t) {
	return e.blur <= 0 ? 0 : e.blur * v(Math.abs(t - e.focus) / Math.max(.001, e.focusRange), 0, 1);
}
function kc(e, t) {
	let n = Math.round(Math.hypot(e, t) * Math.SQRT1_2 * 4) / 4;
	return n < .25 ? void 0 : `blur(${Math.min(20, n)}px)`;
}
var Ac = (e) => (Math.hypot(e[0], e[1]) + Math.hypot(e[2], e[3])) / 2;
//#endregion
//#region ../../../../../../private/tmp/pencil-animestudio-source/packages/core/src/scene/camera.ts
function jc(e, t, n, r) {
	let i = e.camera[t];
	return i ? se(i, n) : r;
}
function Mc(e, t, n, r = !1) {
	let i = [
		Infinity,
		Infinity,
		-Infinity,
		-Infinity
	], a = (e, t) => {
		i = [
			Math.min(i[0], e),
			Math.min(i[1], t),
			Math.max(i[2], e),
			Math.max(i[3], t)
		];
	};
	for (let i of t) {
		let t = e.actors.find((e) => e.id === i);
		if (t && bu(t, n).opacity <= .01) continue;
		if (t && r) {
			let r = t.rig.anchors.face ? "face" : t.rig.anchors.head ? "head" : void 0, o = Su(t, n), [, s, , c] = Sc(t.rig), l = Math.abs(c - s) * Math.hypot(o[0], o[1]) * .14, u = r ? su(e, i, r, n) : p(o, [0, s * .8]);
			a(u[0] - l, u[1] - l * 1.3), a(u[0] + l, u[1] + l * 1.2);
			continue;
		}
		if (t) {
			let e = Su(t, n), [r, i, o, s] = Sc(t.rig);
			for (let t of [
				[r, i],
				[o, i],
				[r, s],
				[o, s]
			]) a(...p(e, t));
			continue;
		}
		let o = e.props.find((e) => e.id === i);
		if (o) {
			let t = Vl(e, o, n);
			a(t.x - 50, t.y - 50), a(t.x + 50, t.y + 50);
		}
	}
	return i;
}
function Nc(e, t) {
	let n = e.doc.camera ?? {}, r = {
		x: jc(e, "x", t, n.x ?? e.width / 2),
		y: jc(e, "y", t, n.y ?? e.height / 2),
		zoom: jc(e, "zoom", t, n.zoom ?? 1),
		rotation: jc(e, "rotation", t, n.rotation ?? 0),
		dolly: jc(e, "dolly", t, 0),
		focus: jc(e, "focus", t, 1),
		blur: jc(e, "blur", t, 0),
		focusRange: jc(e, "focusRange", t, .5),
		motionBlur: jc(e, "motionBlur", t, 0)
	}, i = -1;
	for (let n = 0; n < e.cameraSegments.length; n++) e.cameraSegments[n].start <= t && (i = n);
	let a = Ic(e, i, t, {
		x: r.x,
		y: r.y,
		zoom: r.zoom,
		rotation: r.rotation
	});
	r.x = a.x, r.y = a.y, r.zoom = a.zoom, r.rotation = a.rotation;
	for (let n of e.punches) r.zoom *= Tc(n, t);
	r.zoom = Math.max(Pc, r.zoom);
	let o = Ec(jc(e, "handheld", t, 0), t);
	r.x += o.x / r.zoom, r.y += o.y / r.zoom, r.rotation += o.rotation;
	for (let n of e.shakes) {
		let e = (t - n.start) / n.duration;
		if (e < 0 || e > 1) continue;
		let i = (1 - e) ** 2;
		r.x += k(n.seed, t * n.frequency) * n.amount * i, r.y += k(n.seed + 7, t * n.frequency) * n.amount * i;
	}
	return Dc(r, e.bounds, e.width, e.height), r;
}
var Pc = .001, Fc = (e, t, n) => Math.exp(_(Math.log(Math.max(Pc, e)), Math.log(Math.max(Pc, t)), n));
function Ic(e, t, n, r) {
	if (t < 0) return r;
	let i = e.cameraSegments[t], a = (n) => t === 0 ? {
		x: jc(e, "x", n, r.x),
		y: jc(e, "y", n, r.y),
		zoom: jc(e, "zoom", n, r.zoom),
		rotation: jc(e, "rotation", n, r.rotation)
	} : r, o = (n) => Ic(e, t - 1, n, a(n)), c = () => i.kind !== "move" && i.kind !== "path" && i.kind !== "hold" ? o(i.start) : (i.from ??= o(i.start), i.from);
	switch (i.kind) {
		case "hold": return c();
		case "move": {
			let e = c(), t = i.duration > 0 ? s(i.ease)(v((n - i.start) / i.duration, 0, 1)) : 1;
			return {
				x: _(e.x, i.x ?? e.x, t),
				y: _(e.y, i.y ?? e.y, t),
				zoom: Fc(e.zoom, i.zoom ?? e.zoom, t),
				rotation: _(e.rotation, i.rotation ?? e.rotation, t)
			};
		}
		case "path": {
			let e = c(), t = i.duration > 0 ? s(i.ease)(v((n - i.start) / i.duration, 0, 1)) : 1, [r, a] = wc([[e.x, e.y], ...i.points], t);
			return {
				x: r,
				y: a,
				zoom: Fc(e.zoom, i.zoom ?? e.zoom, t),
				rotation: e.rotation
			};
		}
		case "follow": {
			let t = i.follow, r = bc(t.start, Infinity, t.blend, n), a = e.actors.find((e) => e.id === t.actor);
			t.samples ??= mu(() => vc(t, e.duration, (e) => {
				let t = Su(a, e);
				return [t[4], t[5]];
			}));
			let [s, c] = yc(t.samples, t.start, n), l = o(n);
			return {
				x: _(l.x, s, r),
				y: t.axes === "xy" ? _(l.y, c, r) : l.y,
				zoom: i.zoom === void 0 ? l.zoom : Fc(l.zoom, i.zoom, r),
				rotation: l.rotation
			};
		}
		case "frame": {
			let t = i.frame, r = bc(t.start, Infinity, t.blend, n);
			t.samples ??= mu(() => {
				let n = (n) => {
					let r = Mc(e, t.targets, n, t.on === "face"), i = t.band ? [
						r[0],
						t.band[0],
						r[2],
						t.band[1]
					] : r;
					return Number.isFinite(i[0]) ? Cc(i, e.width, e.height, t.padding, t.minZoom, t.maxZoom) : null;
				};
				if (t.lock === void 0) return hc(t, e.duration, n);
				let r = n(Math.min(e.duration, t.start + t.lock));
				return hc(t, e.duration, () => r);
			});
			let a = o(n), s = gc(t.samples, t.start, n);
			return s ? {
				x: _(a.x, s.x, r),
				y: _(a.y, s.y, r),
				zoom: Fc(a.zoom, s.zoom, r),
				rotation: a.rotation
			} : a;
		}
	}
}
function Lc(e, t, n = 1) {
	let r = _(e.width / 2, t.x, n), i = _(e.height / 2, t.y, n), a = t.zoom ** +n * (n > 0 ? Math.exp(-(t.dolly ?? 0) * (1 - n)) : 1);
	return u(f(e.width / 2, e.height / 2, n > 0 ? t.rotation : 0, a, a), f(-r, -i, 0));
}
//#endregion
//#region ../../../../../../private/tmp/pencil-animestudio-source/packages/core/src/bounds.ts
function Rc(e) {
	let t = [
		1,
		0,
		0,
		1,
		0,
		0
	];
	if (!e) return t;
	for (let [, n, r] of e.matchAll(/(\w+)\s*\(([^)]*)\)/g)) {
		let e = (r.match(/-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi) ?? []).map(Number), i = (e[0] ?? 0) * Math.PI / 180, a;
		switch (n) {
			case "translate":
				a = [
					1,
					0,
					0,
					1,
					e[0] ?? 0,
					e[1] ?? 0
				];
				break;
			case "scale":
				a = [
					e[0] ?? 1,
					0,
					0,
					e[1] ?? e[0] ?? 1,
					0,
					0
				];
				break;
			case "rotate": {
				let t = Math.cos(i), n = Math.sin(i), r = e[1] ?? 0, o = e[2] ?? 0;
				a = [
					t,
					n,
					-n,
					t,
					r - t * r + n * o,
					o - n * r - t * o
				];
				break;
			}
			case "skewX":
				a = [
					1,
					0,
					Math.tan(i),
					1,
					0,
					0
				];
				break;
			case "skewY":
				a = [
					1,
					Math.tan(i),
					0,
					1,
					0,
					0
				];
				break;
			case "matrix":
				a = e.length >= 6 ? [
					e[0],
					e[1],
					e[2],
					e[3],
					e[4],
					e[5]
				] : [
					1,
					0,
					0,
					1,
					0,
					0
				];
				break;
			default: a = [
				1,
				0,
				0,
				1,
				0,
				0
			];
		}
		t = u(t, a);
	}
	return t;
}
function zc(e, t, n, r) {
	let i = Math.min(e, r), a = Math.max(e, r), o = -e + 3 * t - 3 * n + r, s = 2 * (e - 2 * t + n), c = t - e, l = (o) => {
		if (o <= 0 || o >= 1) return;
		let s = 1 - o, c = s * s * s * e + 3 * s * s * o * t + 3 * s * o * o * n + o * o * o * r;
		i = Math.min(i, c), a = Math.max(a, c);
	};
	if (Math.abs(o) < 1e-9) Math.abs(s) > 1e-12 && l(-c / s);
	else {
		let e = s * s - 4 * o * c;
		if (e >= 0) {
			let t = Math.sqrt(e);
			l((-s + t) / (2 * o)), l((-s - t) / (2 * o));
		}
	}
	return [i, a];
}
function Bc(e, t) {
	return e ? t ? [
		Math.min(e[0], t[0]),
		Math.min(e[1], t[1]),
		Math.max(e[2], t[2]),
		Math.max(e[3], t[3])
	] : e : t;
}
function Vc(e, t = [
	1,
	0,
	0,
	1,
	0,
	0
]) {
	let n, r = (e, t) => {
		!Number.isFinite(e) || !Number.isFinite(t) || (n = n ? [
			Math.min(n[0], e),
			Math.min(n[1], t),
			Math.max(n[2], e),
			Math.max(n[3], t)
		] : [
			e,
			t,
			e,
			t
		]);
	}, i = [t], a = 0, o = /^(clipPath|mask|defs|symbol|pattern|marker|linearGradient|radialGradient|filter)$/;
	for (let t of e.matchAll(/<(\/?)([a-zA-Z][\w:-]*)\b((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>/g)) {
		let [, e, n, s, c] = t, l = (e) => RegExp(`(?:^|\\s)${e}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`).exec(s), d = (e) => {
			let t = l(e);
			return t ? t[1] ?? t[2] : void 0;
		}, f = (e, t = 0) => {
			let n = d(e), r = n === void 0 ? NaN : Number.parseFloat(n);
			return Number.isFinite(r) ? r : t;
		};
		if (o.test(n)) {
			e ? a = Math.max(0, a - 1) : c || a++;
			continue;
		}
		if (n === "g" || n === "svg" || n === "a") {
			e ? i.length > 1 && i.pop() : c || i.push(u(i[i.length - 1], Rc(d("transform"))));
			continue;
		}
		if (e || a || d("fill") === "none" && (d("stroke") === void 0 || d("stroke") === "none") || d("display") === "none" || d("visibility") === "hidden" || d("opacity") === "0") continue;
		let m = u(i[i.length - 1], Rc(d("transform"))), h = (e, t) => {
			let n = p(m, [e, t]);
			r(n[0], n[1]);
		};
		switch (n) {
			case "path": {
				let e = d("d");
				if (!e) break;
				try {
					for (let t of Bn(e)) {
						let e = p(m, t.start);
						r(e[0], e[1]);
						for (let [n, i, a] of t.segments) {
							let t = p(m, n), o = p(m, i), s = p(m, a), [c, l] = zc(e[0], t[0], o[0], s[0]), [u, d] = zc(e[1], t[1], o[1], s[1]);
							r(c, u), r(l, d), e = s;
						}
					}
				} catch {}
				break;
			}
			case "rect": {
				let e = f("x"), t = f("y"), n = f("width"), r = f("height");
				if (n > 0 && r > 0) for (let [i, a] of [
					[e, t],
					[e + n, t],
					[e, t + r],
					[e + n, t + r]
				]) h(i, a);
				break;
			}
			case "circle":
			case "ellipse": {
				let e = f("cx"), t = f("cy"), i = n === "circle" ? f("r") : f("rx", f("ry")), a = n === "circle" ? f("r") : f("ry", f("rx"));
				if (i <= 0 || a <= 0) break;
				let o = [m[0] * i, m[1] * i], s = [m[2] * a, m[3] * a], c = p(m, [e, t]), l = Math.hypot(o[0], s[0]), u = Math.hypot(o[1], s[1]);
				r(c[0] - l, c[1] - u), r(c[0] + l, c[1] + u);
				break;
			}
			case "line":
				h(f("x1"), f("y1")), h(f("x2"), f("y2"));
				break;
			case "polygon":
			case "polyline": {
				let e = (d("points") ?? "").trim().split(/[\s,]+/).map(Number);
				for (let t = 0; t + 1 < e.length; t += 2) h(e[t], e[t + 1]);
				break;
			}
		}
	}
	return n;
}
function Hc(e, t = [
	1,
	0,
	0,
	1,
	0,
	0
]) {
	let n;
	for (let r of e) {
		if (r.opacity !== void 0 && r.opacity <= 0) continue;
		let e = r.kind !== "path" && r.transform ? u(t, r.transform) : t;
		if (r.kind === "group") n = Bc(n, Hc(r.children, e));
		else if (r.kind === "markup") n = Bc(n, Vc(r.markup, e));
		else {
			let e = Object.entries(r.attrs).map(([e, t]) => ` ${e}="${String(t).replace(/"/g, "&quot;")}"`).join("");
			n = Bc(n, Vc(`<path d="${r.d}"${e}/>`, t));
		}
	}
	return n;
}
//#endregion
//#region ../../../../../../private/tmp/pencil-animestudio-source/packages/core/src/render.ts
var Uc = (e) => {
	let t = {};
	return t.fill = e.fill ?? "none", e.stroke && (t.stroke = e.stroke), e.strokeWidth !== void 0 && (t["stroke-width"] = e.strokeWidth), e.stroke && (t["stroke-linejoin"] = "round"), e.attrs && Object.assign(t, e.attrs), t;
}, Wc = (e, t) => Hn(e, Vn(e).map((e) => p(t, e)));
function Gc(e, t, n, r) {
	return r === "bone" ? t[n] : u(t[n], e.bones[n].setupWorldInv);
}
function Kc(e, t, n, r) {
	let { state: i, world: a } = t, o = n.opacity * i.opacity[n.index];
	if (!n.visible || o <= 0) return null;
	if (n.visibleWhen) {
		let t = Js(e, i, n.visibleWhen.part);
		if (t === void 0 || !n.visibleWhen.variants.includes(t)) return null;
		let r = n.visibleWhen.and;
		if (r) {
			let t = Js(e, i, r.part);
			if (t === void 0 || !r.variants.includes(t)) return null;
		}
	}
	let s = `${r}${n.id}`, c = o < 1 ? o : void 0;
	switch (n.type) {
		case "rigid": return {
			kind: "markup",
			key: s,
			transform: Gc(e, a, n.bone, n.space),
			opacity: c,
			markup: n.markup
		};
		case "switch": {
			let t = Js(e, i, n.index), r = n.variants[t] ?? "";
			for (let a of n.alt ?? []) {
				if (!(t in a.variants)) continue;
				let n = Js(e, i, a.part);
				if (!(n === void 0 || !a.when.includes(n))) {
					r = a.variants[t];
					break;
				}
			}
			return r ? {
				kind: "markup",
				key: s,
				transform: Gc(e, a, n.bone, n.space),
				opacity: c,
				markup: r
			} : null;
		}
		case "skinned": {
			let t = n.influences.map((t) => u(a[t], e.bones[t].setupWorldInv)), r = Vn(n.path).map((e, r) => {
				let i = n.weights[r], a = 0, o = 0;
				for (let n = 0; n < t.length; n++) {
					if (i[n] === 0) continue;
					let r = p(t[n], e);
					a += r[0] * i[n], o += r[1] * i[n];
				}
				return [a, o];
			});
			return {
				kind: "path",
				key: s,
				opacity: c,
				d: Un(Hn(n.path, r)),
				attrs: Uc(n.style)
			};
		}
		case "hose": {
			let t = n.bones.map((e) => [a[e][4], a[e][5]]), r = n.bones[n.bones.length - 1];
			t.push(p(a[r], [e.bones[r].length, 0]));
			let i = a[n.bones[0]], o = Math.sqrt(Math.abs(i[0] * i[3] - i[1] * i[2])) || 1;
			return {
				kind: "path",
				key: s,
				opacity: c,
				d: Xn(t, n.widths.map((e) => e * o), n.cap, n.smooth),
				attrs: Uc(n.style)
			};
		}
		case "hull": {
			let t = [];
			for (let r of n.points) {
				let n = u(a[r.bone], e.bones[r.bone].setupWorldInv), i = p(n, r.at), o = Math.sqrt(Math.abs(n[0] * n[3] - n[1] * n[2])) || 1;
				for (let e = 0; e < 20; e++) {
					let n = e / 20 * Math.PI * 2;
					t.push([i[0] + Math.cos(n) * r.r * o, i[1] + Math.sin(n) * r.r * o]);
				}
			}
			return {
				kind: "path",
				key: s,
				opacity: c,
				d: Jc(t),
				attrs: Uc(n.style)
			};
		}
		case "solid": {
			if (!e.rig3d || !t.frame3d) return null;
			let r = Le(n.bodies, n.step, e.rig3d, t.frame3d, (t, n) => p(u(a[t], e.bones[t].setupWorldInv), n));
			return r.length ? {
				kind: "group",
				key: s,
				opacity: c,
				children: r.map((e, t) => ({
					kind: "path",
					key: `${s}.${t}`,
					d: e.d,
					attrs: e.attrs
				}))
			} : null;
		}
		case "morph": {
			let r = qc(e, t, n), i = n.clip === void 0 ? void 0 : e.parts[n.clip];
			if (i?.type === "morph") {
				let a = `clip-${s.replace(/[^\w-]/g, "_")}`, o = Object.entries(Uc(n.style)).map(([e, t]) => ` ${e}="${String(t).replace(/"/g, "&quot;")}"`).join("");
				return {
					kind: "markup",
					key: s,
					opacity: c,
					markup: `<clipPath id="${a}"><path d="${qc(e, t, i)}"/></clipPath><path d="${r}"${o} clip-path="url(#${a})"/>`
				};
			}
			return {
				kind: "path",
				key: s,
				opacity: c,
				d: r,
				attrs: Uc(n.style)
			};
		}
	}
}
function qc(e, t, n) {
	let r = t.state.morph[n.index], i = Vn(n.base), a = i.map((e) => [e[0], e[1]]);
	for (let [e, t] of Object.entries(r)) {
		let r = n.shapes[e];
		if (!r || t === 0) continue;
		let o = Vn(r);
		for (let e = 0; e < a.length; e++) a[e][0] += (o[e][0] - i[e][0]) * t, a[e][1] += (o[e][1] - i[e][1]) * t;
	}
	let o = Gc(e, t.world, n.bone, n.space);
	return Un(Wc(Hn(n.base, a), o));
}
function Jc(e) {
	let t = [...e].sort((e, t) => e[0] - t[0] || e[1] - t[1]), n = (e, t, n) => (t[0] - e[0]) * (n[1] - e[1]) - (t[1] - e[1]) * (n[0] - e[0]), r = [], i = [];
	for (let e of t) {
		for (; r.length >= 2 && n(r[r.length - 2], r[r.length - 1], e) <= 0;) r.pop();
		r.push(e);
	}
	for (let e = t.length - 1; e >= 0; e--) {
		let r = t[e];
		for (; i.length >= 2 && n(i[i.length - 2], i[i.length - 1], r) <= 0;) i.pop();
		i.push(r);
	}
	let a = [...r.slice(0, -1), ...i.slice(0, -1)];
	if (a.length < 3) return "";
	let o = (e) => Math.round(e * 100) / 100, s = (e, t) => [(e[0] + t[0]) / 2, (e[1] + t[1]) / 2], c = s(a[a.length - 1], a[0]), l = `M${o(c[0])} ${o(c[1])}`;
	for (let e = 0; e < a.length; e++) {
		let t = s(a[e], a[(e + 1) % a.length]);
		l += ` Q${o(a[e][0])} ${o(a[e][1])} ${o(t[0])} ${o(t[1])}`;
	}
	return l + " Z";
}
function Yc(e, t, n = "", r) {
	let i = [], a, o = (n) => (a ??= [], a[n] ??= ir(e.deformers[n], e.bones, t.world, t.state.deform?.[n] ?? e.deformers[n].defaults));
	for (let a of t.drawOrder ?? e.drawOrder) {
		if (r && !r(a.id)) continue;
		let s = Kc(e, t, a, n), c = e.partDeformers[a.index];
		s && c?.length && (s = xr(s, c.map(o), e)), s && i.push(s);
	}
	return i;
}
var Xc = (e) => String(e).replace(/&/g, "&amp;").replace(/"/g, "&quot;"), Zc = (e) => Object.entries(e).filter(([, e]) => e !== void 0).map(([e, t]) => ` ${e}="${Xc(typeof t == "number" ? j(t) : t)}"`).join(""), Qc = /* @__PURE__ */ new Map(), $c = (e) => `translate(${j(2 * e)} 0) scale(-1 1)`, el = {
	start: "end",
	end: "start"
};
function tl(e) {
	if (!e.includes("<text")) return e;
	let t = Qc.get(e);
	if (t !== void 0) return t;
	let n = e.replace(/<text\b([^>]*?)(\/?)>/g, (e, t, n) => {
		if (/\sdata-mirror\s*=\s*["']keep["']/.test(t)) return e;
		let r = parseFloat(/\sx\s*=\s*["']\s*(-?[\d.]+)/.exec(t)?.[1] ?? "0") || 0, i = t, a = !1;
		i = i.replace(/(\stext-anchor\s*=\s*["'])(start|middle|end)(["'])/, (e, t, n, r) => (a = !0, `${t}${el[n] ?? n}${r}`)), a || (i = i.replace(/(\sstyle\s*=\s*["'][^"']*?text-anchor\s*:\s*)(start|middle|end)/, (e, t, n) => (a = !0, `${t}${el[n] ?? n}`))), a || (i += " text-anchor=\"end\"");
		let o = !1;
		return i = i.replace(/(\stransform\s*=\s*)(["'])([^"']*)\2/, (e, t, n, i) => (o = !0, `${t}${n}${i} ${$c(r)}${n}`)), o || (i += ` transform="${$c(r)}"`), `<text${i}${n}>`;
	});
	return Qc.size > 2e3 && Qc.clear(), Qc.set(e, n), n;
}
function nl(e, t = !1) {
	let n;
	return e.forEach((r, i) => {
		if (r.kind === "path") return;
		let a = r.transform ? r.transform[0] * r.transform[3] - r.transform[1] * r.transform[2] < 0 !== t : t, o = r;
		if (r.kind === "group") {
			let e = nl(r.children, a);
			e !== r.children && (o = {
				...r,
				children: e
			});
		} else a && r.markup.includes("<text") && (o = {
			...r,
			markup: tl(r.markup)
		});
		o !== r && ((n ??= [...e])[i] = o);
	}), n ?? e;
}
function rl(e) {
	let t = {
		transform: "transform" in e && e.transform && !N(e.transform) ? M(e.transform) : void 0,
		opacity: e.opacity,
		filter: "svgFilter" in e ? e.svgFilter : void 0
	}, n = (t) => "filter" in e && e.filter ? `<g style="filter:${e.filter}">${t}</g>` : t, r = (t) => {
		if (e.kind === "path" || !(e.blend || e.clip || e.mask)) return n(t);
		let r = e.blend && e.blend !== "normal" ? `mix-blend-mode:${e.blend}` : void 0;
		return `<g${Zc({
			"clip-path": e.clip,
			mask: e.mask,
			style: r
		})}>${n(t)}</g>`;
	};
	switch (e.kind) {
		case "group": return r(`<g${Zc({
			id: e.id,
			...t
		})}>${e.children.map(rl).join("")}</g>`);
		case "markup": return r(`<g${Zc(t)}>${e.markup}</g>`);
		case "path": return `<path${Zc({
			d: e.d,
			...e.attrs,
			opacity: e.opacity
		})}/>`;
	}
}
function il(e) {
	let t = e.background ? `<rect width="100%" height="100%" fill="${Xc(e.background)}"/>` : "", n = e.defs ? `<defs>${e.defs}</defs>` : "";
	return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${e.width}" height="${e.height}" viewBox="0 0 ${e.width} ${e.height}">` + n + t + e.nodes.map(rl).join("") + "</svg>";
}
//#endregion
//#region ../../../../../../private/tmp/pencil-animestudio-source/packages/core/src/scene/targets.ts
var al = .35;
function ol(e, t, n, r = !1, i) {
	if (t == null) return null;
	if (Array.isArray(t)) return t;
	if (typeof t != "string") return null;
	let a = e.actors.find((e) => e.id === t);
	if (a) {
		let t = a.rig.anchors.head;
		return t && r ? su(e, a.id, "head", n, i?.get(a.id)) : p(Su(a, n), t ? t.at : [0, 0]);
	}
	let o = e.props.find((e) => e.id === t);
	if (o) {
		let t = Vl(e, o, n, i);
		return [t.x, t.y];
	}
	return null;
}
function sl(e, t, n, r) {
	let i = {}, a = s("sineInOut");
	for (let [o, s] of Object.entries(t.look)) {
		let t = -1;
		for (let e = 0; e < s.length; e++) s[e].t <= n && (t = e);
		if (t < 0) {
			i[o] = null;
			continue;
		}
		let c = ol(e, s[t].v, n), l = t > 0 ? ol(e, s[t - 1].v, n) : null, u = a(v((n - s[t].t) / al, 0, 1));
		c && l ? i[o] = {
			point: p(r, [_(l[0], c[0], u), _(l[1], c[1], u)]),
			weight: 1
		} : c ? i[o] = {
			point: p(r, c),
			weight: u
		} : l ? i[o] = {
			point: p(r, l),
			weight: 1 - u
		} : i[o] = null;
	}
	return i;
}
function cl(e, t, n) {
	let r = Infinity, i = Infinity, a = -Infinity, o = -Infinity;
	for (let n of e.rig.bones) {
		let e = t.world[n.index];
		for (let t of [p(e, [0, 0]), p(e, [n.length, 0])]) r = Math.min(r, t[0]), i = Math.min(i, t[1]), a = Math.max(a, t[0]), o = Math.max(o, t[1]);
	}
	let s = Math.max(120, (Math.max(o, 0) - Math.min(i, 0)) / 3), c = [
		[r - s, i - s],
		[a + s, i - s],
		[r - s, o + s],
		[a + s, o + s]
	].map((e) => p(n, e));
	return [
		Math.min(...c.map((e) => e[0])),
		Math.min(...c.map((e) => e[1])),
		Math.max(...c.map((e) => e[0])),
		Math.max(...c.map((e) => e[1]))
	];
}
function ll(e, t, n) {
	if (!t.mounts) return;
	let r = vu(e, t, n), i;
	for (let e of t.mounts) e.t <= r && (i = e);
	if (!i?.on || !i.behind) return;
	let a = e.actors.find((e) => e.id === i.on);
	return a ? {
		parts: new Set(i.behind),
		z: bu(a, n).z
	} : void 0;
}
var ul = .3;
function dl(e, t, n, r, i) {
	let a = t[0] - e[0], o = t[1] - e[1], s = Math.hypot(a, o);
	if (s < 1e-9 || i <= 0) return [0, 0];
	let c = -o / s, l = a / s, u = (r[0] - e[0]) * c + (r[1] - e[1]) * l;
	(u > 1e-6 * s || Math.abs(u) <= 1e-6 * s && (l > 1e-9 || Math.abs(l) <= 1e-9 && c < 0)) && (c = -c, l = -l);
	let d = i * ul * s * Math.sin(Math.PI * n);
	return [c * d, l * d];
}
function fl(e, t, n, r, i) {
	if (!t.reach) return;
	let a = e.animation.arcs ?? 0, o = {}, c = (e) => {
		if (!e?.target || Array.isArray(e.target) || !("prop" in e.target) || e.target.from === void 0) return;
		let t = e.target.from * Math.PI / 180;
		return [Math.cos(t), Math.sin(t)];
	}, l = s("sineInOut"), u = (r) => {
		if (!r?.target) return null;
		if (Array.isArray(r.target)) return r.target;
		if ("prop" in r.target) {
			let i = r.target, a = e.props.find((e) => e.id === i.prop);
			return a ? p(uu(Vl(e, a, n, a.grabs.some((e) => e.actor === t.id && n >= e.start && n < e.end) ? new Map([[t.id, Ks(t.rig, {
				time: n,
				clips: t.clips,
				tracks: t.tracks,
				seed: t.seed,
				clock: t.clock
			})]]) : void 0)), i.point) : null;
		}
		let i = e.actors.find((e) => e.id === r.target.actor);
		return !i || Kl.has(i) ? null : su(e, i.id, r.target.anchor, n);
	}, f, h;
	for (let [e, s] of Object.entries(t.reach)) {
		let g = -1;
		for (let e = 0; e < s.length; e++) s[e].t <= n && (g = e);
		if (g < 0) continue;
		let y = s[g], b = y.blend > 0 ? l(v((n - y.t) / y.blend, 0, 1)) : 1, x = t.rig.ik.findIndex((t) => t.id === e), S = t.rig.ik[x];
		if (!S) continue;
		let C, w, T = () => {
			if (!C) {
				let r = f ??= i?.pose() ?? Ks(t.rig, {
					time: n,
					clips: t.clips,
					tracks: t.tracks,
					seed: t.seed,
					clock: t.clock
				}), a = i?.ikOffset?.[e];
				C = [S.restTarget[0] + r.state.ikX[x] + (a?.[0] ?? 0), S.restTarget[1] + r.state.ikY[x] + (a?.[1] ?? 0)];
				let o = r.world[S.bones[0]];
				w = [o[4], o[5]];
			}
			return C;
		}, E = /* @__PURE__ */ new Map(), D = (e) => {
			let t = E.get(e);
			if (!t) {
				let n = u(s[e]);
				t = n ? {
					point: n,
					weight: 1
				} : {
					point: null,
					weight: 0
				}, E.set(e, t);
			}
			return t;
		}, O = (e, t, n) => {
			let i = _(e.weight, t.weight, n), o;
			if (!e.point || e.weight <= 0) o = t.point;
			else if (!t.point || t.weight <= 0) o = e.point;
			else if (e.weight === t.weight) o = [_(e.point[0], t.point[0], n), _(e.point[1], t.point[1], n)];
			else {
				let r = e.weight * (1 - n), i = t.weight * n;
				o = [(e.point[0] * r + t.point[0] * i) / (r + i), (e.point[1] * r + t.point[1] * i) / (r + i)];
			}
			if (a > 0 && o && i > 1e-9) {
				let s = T(), c = (e) => {
					if (!e.point) return s;
					let t = p(r, e.point);
					return [s[0] + (t[0] - s[0]) * e.weight, s[1] + (t[1] - s[1]) * e.weight];
				}, l = m(h ??= d(r), dl(c(e), c(t), n, w, a));
				o = [o[0] + l[0] / i, o[1] + l[1] / i];
			}
			return {
				point: o,
				weight: i
			};
		}, k = (e, t) => {
			if (e < 0) return {
				point: null,
				weight: 0
			};
			let n = s[e], r = n.blend > 0 ? l(v((t - n.t) / n.blend, 0, 1)) : 1, i = D(e);
			return r >= 1 ? i : O(k(e - 1, n.t), i, r);
		}, A = b < 1 ? k(g - 1, y.t) : void 0, j = D(g), M = A ? O(A, j, b) : j;
		if (!M.point) continue;
		let N = pl(A?.point && A.weight > 0 ? c(s[g - 1]) : void 0, j.weight > 0 ? c(y) : void 0, b);
		o[e] = {
			point: p(r, M.point),
			weight: M.weight,
			...N ? { from: N } : {}
		};
	}
	return o;
}
function pl(e, t, n) {
	if (!e || !t) return n < .5 ? e : t;
	let r = [_(e[0], t[0], n), _(e[1], t[1], n)], i = Math.hypot(r[0], r[1]);
	return i < 1e-6 ? n < .5 ? e : t : [r[0] / i, r[1] / i];
}
function ml(e, t) {
	let n = e.ground;
	if (!n || !n.feet.length) return;
	let r = Math.hypot(t[2], t[3]) || 1, i = ti(n.surface, t[4]), a = {};
	for (let o of n.feet) {
		let s = e.rig.ik.find((e) => e.id === o);
		if (!s) continue;
		let c = p(t, s.restTarget)[0];
		a[o] = [0, (ti(n.surface, c) - i) / r];
	}
	return a;
}
//#endregion
//#region ../../../../../../private/tmp/pencil-animestudio-source/packages/core/src/scene/drawing.ts
function hl(e, t, n, r, i) {
	let a = Lc(e, t, 1);
	if (typeof n != "string") return p(a, n);
	let o = e.actors.find((e) => e.id === n);
	if (o) {
		let n = u(Lc(e, t, o.def.parallax ?? 1), Su(o, r)), a = o.rig.anchors.head, s = i.get(o.id), c = a && s ? p(u(s.world[a.bone], o.rig.bones[a.bone].setupWorldInv), a.at) : [0, 0];
		return p(n, [c[0] * vo, c[1] * vo]);
	}
	let s = e.props.find((e) => e.id === n);
	if (s) {
		let t = Vl(e, s, r, i);
		return p(a, [t.x, t.y]);
	}
	return p(a, [0, 0]);
}
function gl(e, t, n, r, i) {
	let a = n === void 0 ? null : ol(e, n, r, !0, i);
	return a ? p(Lc(e, t, 1), a) : [e.width / 2, e.height / 2];
}
var _l = 2.4, vl = 1;
function yl(e, t, n, r, i) {
	let a = `boil-${e.replace(/[^\w-]/g, "_")}`, o = Math.floor(n * r / 2 + 1e-6) + 1 + D(e) % 1e5, s = Ac(i) || 1, c = t * v(_l * s, vl, _l) / s;
	return {
		ref: `url(#${a})`,
		def: `<filter id="${a}" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="2" seed="${o}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="${j(c)}" xChannelSelector="R" yChannelSelector="G"/></filter>`
	};
}
function bl(e, t, n, r, i, a) {
	let o = [], s = hu(e, t, n);
	return (e.afterimages ?? []).forEach((n, c) => {
		if (n.actor !== t.id) return;
		let l = pi(n.start, n.start + n.duration, n.count, n.spacing, s);
		if (!l.length) return;
		let d = `afterimage-${t.id}-${c}`;
		a.push(fi(d, n.color, n.tint));
		for (let [a, s] of l) {
			let l = bu(t, s), f = mi(n.opacity, a, n.count) * l.opacity;
			f > .005 && o.push({
				z: i,
				node: {
					kind: "group",
					key: `${d}-${a}`,
					transform: u(r, uu(l)),
					opacity: f,
					svgFilter: `url(#${d.replace(/[^\w-]/g, "_")})`,
					children: Yc(t.rig, ou(e, t, s), `${t.id}-a${c}k${a}-`)
				}
			});
		}
	}), o;
}
function xl(e, t, n) {
	let r = e.animation.smear ?? 0;
	for (let i of e.smearSpans ?? []) i.actor === t.id && n >= i.start - 1e-9 && n < i.end && (r = Math.max(r, i.amount));
	return r;
}
function Sl(e, t, n) {
	let r = (n) => {
		let r = e.rig.anchors[n];
		return p(u(t.world[r.bone], e.rig.bones[r.bone].setupWorldInv), r.at);
	};
	if (n === "origin") return [0, 0];
	if (n === "body" && !e.rig.anchors.body) {
		let t = e.rig.anchors.head ? r("head") : [0, 0];
		return [t[0] * vo, t[1] * vo];
	}
	return e.rig.anchors[n] ? r(n) : [0, 0];
}
function Cl(e, t, n, r, i) {
	let a;
	for (let o of e.stretches ?? []) {
		if (o.actor !== t.id) continue;
		let e = bi((i - o.start) / o.duration);
		if (e === 0) continue;
		let s = xi(p(r, Sl(t, n, o.anchor)), o.angle, 1 + o.amount * e);
		a = a ? u(s, a) : s;
	}
	return a;
}
function wl(e, t, n, r, i, a) {
	if (!e) return;
	let o = (e) => e === "scene" ? r : e === "local" ? i : [
		1,
		0,
		0,
		1,
		0,
		0
	], s;
	if (e.filter) {
		let n = Pi("look", t);
		a.push(ji(n, e.filter, e.size)), s = `url(#${n})`;
	}
	let c, l;
	if (e.clip) {
		let n = Pi("clip", t);
		a.push(Mi(n, e.clip.art, o(e.clip.space))), c = `url(#${n})`;
	}
	if (e.mask) {
		let n = Pi("mask", t);
		a.push(Ni(n, e.mask.art, o(e.mask.space))), l = `url(#${n})`;
	}
	n.forEach((t, r) => {
		t.kind !== "path" && (s && (t.kind === "markup" ? n[r] = {
			...t,
			markup: `<g filter="${s}">${t.markup}</g>`
		} : n[r] = {
			...t,
			children: [{
				kind: "group",
				key: `${t.key}-look`,
				svgFilter: s,
				children: t.children
			}]
		}), n[r] = {
			...n[r],
			...e.blend ? { blend: e.blend } : {},
			...c ? { clip: c } : {},
			...l ? { mask: l } : {}
		});
	});
}
function Tl(e) {
	return e.kind === "path" ? !1 : e.svgFilter || e.filter || e.blend || e.clip || e.mask || e.opacity !== void 0 && e.opacity < 1 ? !0 : e.kind === "group" ? e.children.some(Tl) : /\s(?:filter|mask|clip-path|opacity)\s*=|mix-blend-mode/.test(e.markup);
}
function El(e) {
	return e.kind === "path" ? !1 : e.kind === "group" ? e.children.some(El) : /<(?:use|text|image|foreignObject)\b/.test(e.markup);
}
function Dl(e, t, n) {
	return e.filter(({ node: e }) => {
		if (!Tl(e) || El(e)) return !0;
		let r = Hc([e]);
		return r ? r[2] >= -t && r[0] <= 2 * t && r[3] >= -n && r[1] <= 2 * n : !0;
	});
}
function Ol(e, t, n, r) {
	let i;
	for (let n of e.fx) n.type === "impactFrame" && n.variant && n.variant !== "flash" && t >= n.start && t <= n.start + n.duration && (i = n);
	if (!i) return n;
	let a = i.variant, o = (t - i.start) / i.duration >= .499999, s = i.color, c = i.fill ?? "#ffffff", [l, u] = o ? [c, s] : [s, c], d = `impact-${i.seed}`;
	r.push(gi(d, a, l, u));
	let f = `url(#${d})`, p = (e) => e.kind !== "path" && !e.svgFilter ? {
		...e,
		svgFilter: f
	} : {
		kind: "group",
		key: e.key,
		svgFilter: f,
		children: [{
			...e,
			key: `${e.key}-in`
		}]
	}, m = e.width, h = e.height, g = (e) => `<rect x="0" y="0" width="${m}" height="${h}" fill="${e}"/>`;
	if (a === "invert") return [...e.background ? [{
		z: -Infinity,
		order: -1,
		node: {
			kind: "markup",
			key: "impact-bg",
			markup: g(_i(e.background))
		}
	}] : [], ...n.map((e) => ({
		...e,
		node: p(e.node)
	}))];
	let _ = n.filter((e) => !e.node.key.startsWith("shade-") && e.node.key !== "lighting");
	if (a === "posterize") return [...e.background ? [{
		z: -Infinity,
		order: -1,
		node: {
			kind: "markup",
			key: "impact-bg",
			markup: g(vi(e.background, l, u))
		}
	}] : [], ..._.map((e) => ({
		...e,
		node: p(e.node)
	}))];
	let v = _.findIndex((e) => e.z < 1e6 && /^(actor|prop|afterimage)-/.test(e.node.key));
	return v < 0 && (v = _.findIndex((e) => e.z >= 1e6)), v < 0 && (v = _.length), [{
		z: v < _.length ? _[v].z : Infinity,
		order: -1,
		node: {
			kind: "markup",
			key: "impact-backdrop",
			markup: g(u)
		}
	}, ..._.slice(v).map((e) => e.z < 1e6 ? {
		...e,
		node: p(e.node)
	} : e)];
}
//#endregion
//#region ../../../../../../private/tmp/pencil-animestudio-source/packages/core/src/scene/props.ts
var kl = /* @__PURE__ */ new Set();
function Al(e, t, n) {
	let r = n.hang;
	if (!r) return;
	if (n.hangBake) return n.hangBake;
	let i = e.actors.find((e) => e.id === n.actor);
	if (!i || kl.has(n) || $l.has(i)) return;
	let a = [...Kl], o = [...fu];
	Kl.clear(), fu.clear(), kl.add(n);
	try {
		let a = Math.min(n.end, e.duration);
		n.hangBake = mu(() => tc({
			start: n.start,
			duration: Math.max(0, a - n.start),
			pivotAt: (t) => su(e, i.id, n.anchor, t),
			mirroredAt: (e) => {
				let t = Su(i, e);
				return t[0] * t[3] - t[1] * t[2] < 0;
			},
			lengthAt: (e) => r.length * Math.abs(lu(t.placement, t.def, e).scale[1]),
			gravity: r.gravity,
			damping: r.damping,
			limit: r.limit
		}));
	} finally {
		kl.delete(n), Kl.clear(), fu.clear();
		for (let e of a) Kl.add(e);
		for (let e of o) fu.add(e);
	}
	return n.hangBake;
}
function jl(e, t, n) {
	let r = t.grabs.find((e) => n >= e.start && n < e.end);
	if (!r?.hang) return 0;
	let i = e.actors.find((e) => e.id === r.actor), a = i ? Math.max(r.start, vu(e, i, n)) : n;
	return nc(Al(e, t, r), a);
}
function Ml(e, t, n, r, i, a) {
	let o = n.hang, s = su(e, n.actor, n.anchor, r, a), c = Su(e.actors.find((e) => e.id === n.actor), r), l = i.flip !== c[0] * c[3] - c[1] * c[2] < 0, u = -jl(e, t, r) * Math.PI / 180, d = Math.cos(u), f = Math.sin(u), p = o.point[0] * i.scale[0] * (l ? -1 : 1), m = o.point[1] * i.scale[1];
	return {
		...i,
		x: s[0] - (p * d - m * f),
		y: s[1] - (p * f + m * d),
		rotation: u * 180 / Math.PI,
		flip: l
	};
}
var Nl = .35, Pl = .25;
function Fl(e, t) {
	let n = e.rig.anchors[t];
	if (!n) return;
	let r = e.rig.bones[n.bone]?.parent;
	return e.rig.ik.find((e) => e.bones.length > 0 && e.bones[e.bones.length - 1] === r);
}
var Il = /* @__PURE__ */ new WeakMap();
function Ll(e, t, n, r) {
	let i = n.fit;
	if (!i || i.length !== 2 || !("anchor" in i[0]) || !("anchor" in i[1])) return;
	let a = i[0], o = i[1], s = e.actors.find((e) => e.id === n.actor);
	if (!s || a.anchor === o.anchor) return;
	let c = Fl(s, a.anchor), l = Fl(s, o.anchor);
	if (!c || !l || c === l) return;
	let f = Su(s, r), m = Il.get(n), h = m?.find((e) => e.t === r && e.m.every((e, t) => e === f[t]));
	if (h) return h.hold;
	let g = s.rig, _ = Ks(g, {
		time: vu(e, s, r),
		clips: s.clips,
		tracks: s.tracks,
		seed: s.seed,
		clock: s.clock
	}), v = (e) => {
		let t = g.anchors[e], n = _.world[t.bone];
		return {
			anchor: p(u(n, g.bones[t.bone].setupWorldInv), t.at),
			wrist: [n[4], n[5]]
		};
	}, y = v(a.anchor), b = v(o.anchor), x = c.bones[c.bones.length - 1], S = l.bones[l.bones.length - 1], C = _.frame3d, w = C?.tipView.get(x), T = C?.tipView.get(S), E = 1, D = 1, O = [], k = b.anchor[0] - y.anchor[0], A = b.anchor[1] - y.anchor[1];
	if (C && w && T) {
		let e = T[0] - w[0], t = T[1] - w[1], n = Math.hypot(e, t, T[2] - w[2]);
		if (n > 1e-6) {
			D = Math.hypot(e, t) / n, E = Math.max(Nl, D);
			let r = Nl * n;
			Math.abs(k) < r && (k = Math.cos(C.yaw) < 0 ? -r : r);
			let i = C.tipDepth.get(x) ?? 0, s = C.tipDepth.get(S) ?? 0;
			i - s > .3 * n ? O.push(o.anchor) : s - i > .3 * n && O.push(a.anchor);
		}
	}
	let j = p(f, y.anchor), M = p(f, b.anchor), N = f[0] * k + f[2] * A, ee = f[1] * k + f[3] * A, P = lu(t.placement, t.def, r), F = Math.abs(o.point[0] - a.point[0]) >= Math.abs(o.point[1] - a.point[1]) ? [P.scale[0] * E, P.scale[1]] : [P.scale[0], P.scale[1] * E], te = Math.atan2(ee, N), ne = (e) => {
		let t = e ? -1 : 1, n = [a.point[0] * F[0] * t, a.point[1] * F[1]], r = [o.point[0] * F[0] * t, o.point[1] * F[1]];
		return {
			p1: n,
			p2: r,
			rot: te - Math.atan2(r[1] - n[1], r[0] - n[0])
		};
	}, re = P.flip, I = ne(re);
	Math.cos(I.rot) < 0 && (I = ne(re = !re));
	let L = Math.cos(I.rot), ie = Math.sin(I.rot), ae = (e) => [e[0] * L - e[1] * ie, e[0] * ie + e[1] * L], R = ae([(I.p1[0] + I.p2[0]) / 2, (I.p1[1] + I.p2[1]) / 2]), z = (j[0] + M[0]) / 2 - R[0], oe = (j[1] + M[1]) / 2 - R[1], se = d(f), ce = C?.k ?? 1, le = C ? ot(C.pos[0], C.yaw, C.pitch)[2] : 0, ue = {}, de = (e, t, n) => {
		if (!O.includes(n) || D >= E) return e;
		let r = D / E;
		return [t[0] + (e[0] - t[0]) * r, t[1] + (e[1] - t[1]) * r];
	};
	for (let [e, t, n, r] of [[
		c,
		y,
		de(I.p1, I.p2, a.anchor),
		w
	], [
		l,
		b,
		de(I.p2, I.p1, o.anchor),
		T
	]]) {
		let i = ae(n), a = p(se, [z + i[0], oe + i[1]]);
		ue[e.id] = {
			point: [a[0] - (t.anchor[0] - t.wrist[0]), a[1] - (t.anchor[1] - t.wrist[1])],
			weight: 1,
			...r ? { depth: le + (r[2] - le) / ce } : {}
		};
	}
	let fe = {
		placement: {
			x: z,
			y: oe,
			rotation: I.rot * 180 / Math.PI,
			scale: F,
			flip: re
		},
		holds: ue,
		behind: O
	}, pe = m ?? [];
	return pe.push({
		t: r,
		m: f,
		hold: fe
	}), pe.length > 4 && pe.shift(), Il.set(n, pe), fe;
}
function Rl(e, t, n) {
	let r;
	for (let i of e.props) for (let a of i.grabs) {
		if (a.actor !== t.id || n < a.start || n >= a.end + .25 || !a.fit) continue;
		let o = n < a.end, s = Ll(e, i, a, o ? n : a.end - 1e-4);
		if (!s) continue;
		let c = o ? 1 : 1 - (n - a.end) / Pl, l = c * c * (3 - 2 * c);
		for (let [e, t] of Object.entries(s.holds)) l > (r?.[e]?.weight ?? 0) && ((r ??= {})[e] = {
			...t,
			weight: l
		});
	}
	return r;
}
function zl(e, t, n, r, i, a, o) {
	let s = Ll(e, t, n, r);
	if (s) return s.placement;
	let [c, l] = n.fit, d = a ? -1 : 1, f = (e, t) => [e[0] * t[0] * d, e[1] * t[1]], p = (e) => {
		let [t, n] = f(c.point, e), [r, i] = f(l.point, e);
		return Math.atan2(i - n, r - t);
	}, m = su(e, n.actor, c.anchor, r, o), h = e.actors.find((e) => e.id === n.actor), g = h.rig.anchors[c.anchor], _ = o ?? ou(e, h, r), v = u(Su(h, r), u(_.world[g.bone], h.rig.bones[g.bone].setupWorldInv)), y = v[0] * v[3] - v[1] * v[2] < 0, b = y ? -Math.atan2(v[1], -v[0]) : Math.atan2(v[1], v[0]), x, S, C;
	if (l && "anchor" in l) {
		let t = su(e, n.actor, l.anchor, r, o);
		x = Math.atan2(t[1] - m[1], t[0] - m[0]) - p(i);
	} else if (l && "dir" in l) {
		let e = h.rig.rig3d, t = _.frame3d?.yaw ?? 0, n = _.frame3d?.pitch ?? (e?.pitch ?? 0) * Math.PI / 180, r = _.state.controls[l.view ?? "view"], a = typeof r == "string" ? r : r && typeof r == "object" ? Object.entries(r).sort((e, t) => t[1] - e[1])[0]?.[0] : void 0;
		if (a && e) {
			let n = a.startsWith("~"), r = e.views[n ? a.slice(1) : a];
			r !== void 0 && (t = (n ? -r : r) * Math.PI / 180);
		}
		let o = ot(l.dir, t, n), s = Math.hypot(o[0], o[1]) / (Math.hypot(...l.dir) || 1), u = Math.abs(l.point[0] - c.point[0]) >= Math.abs(l.point[1] - c.point[1]);
		if (S = u ? [i[0] * Math.max(.2, s), i[1]] : [i[0], i[1] * Math.max(.2, s)], l.face) {
			let e = ot(l.face, t, n)[2] / (Math.hypot(...l.face) || 1), r = Math.max(Bl, Math.abs(e));
			S = u ? [S[0], S[1] * r] : [S[0] * r, S[1]], C = e >= 0 ? "front" : "back";
		}
		let d = Math.atan2(o[1], o[0]) + (l.fixed ? 0 : y ? -b : b);
		x = (y ? Math.PI - d : d) - p(S);
	} else if (l) {
		let e = l.angle * Math.PI / 180 + (l.fixed ? 0 : y ? -b : b);
		x = (y ? Math.PI - e : e) - p(i);
	} else x = b;
	let w = Math.cos(x), T = Math.sin(x), [E, D] = f(c.point, S ?? i);
	return {
		x: m[0] - (E * w - D * T),
		y: m[1] - (E * T + D * w),
		rotation: x * 180 / Math.PI,
		...S ? { scale: S } : {},
		...C ? { side: C } : {}
	};
}
var Bl = .3;
function Vl(e, t, n, r) {
	let i = Wl(e, t, n, r), a = t.rides ? [...t.rides].reverse().find((e) => e.t <= n) : void 0;
	if (!a || t.grabs.some((e) => n >= e.start && n < e.end && e.start > a.t)) return i;
	if (!a.on) return [...t.rides].reverse().find((e) => e.t < a.t)?.on ? {
		...Vl(e, t, a.t - 1e-4),
		opacity: i.opacity,
		z: i.z
	} : i;
	let o = e.props.find((e) => e.id === a.on);
	if (!o || Hl.has(t)) return i;
	Hl.add(t);
	try {
		let s = Wl(e, t, a.t), c = Vl(e, o, a.t), l = Vl(e, o, n, r), u = c.rotation * Math.PI / 180, d = l.rotation * Math.PI / 180, f = s.x - c.x, p = s.y - c.y, m = f * Math.cos(-u) - p * Math.sin(-u), h = f * Math.sin(-u) + p * Math.cos(-u);
		return {
			...i,
			x: l.x + m * Math.cos(d) - h * Math.sin(d),
			y: l.y + m * Math.sin(d) + h * Math.cos(d),
			rotation: s.rotation + (l.rotation - c.rotation)
		};
	} finally {
		Hl.delete(t);
	}
}
var Hl = /* @__PURE__ */ new Set();
function Ul(e, t, n) {
	return Wl(e, t, n.end - 1e-4);
}
function Wl(e, t, n, r) {
	let i = lu(t.placement, t.def, n), a = t.grabs.find((e) => n >= e.start && n < e.end);
	if (a) {
		let t = e.actors.find((e) => e.id === a.actor);
		t && (i.opacity *= Math.min(1, Math.max(0, bu(t, n).opacity)));
	}
	if (!a) {
		let r = t.grabs.filter((e) => e.keep && e.end <= n).sort((e, t) => t.end - e.end)[0];
		if (r && !t.def.body) return Ul(e, t, r);
	}
	if (a?.fit) return {
		...i,
		...zl(e, t, a, n, i.scale, i.flip, r?.get(a.actor))
	};
	if (a?.hang) return Ml(e, t, a, n, i, r?.get(a.actor));
	if (a) {
		let t = r?.get(a.actor), o = su(e, a.actor, a.anchor, n, t), s = cu(e, a.actor, a.anchor, n, t);
		return {
			...i,
			x: o[0],
			y: o[1],
			...s ? { rotation: i.rotation + s } : {}
		};
	}
	let o = e.rigid?.sample(t.id, n);
	return o ? {
		...i,
		x: o.x,
		y: o.y,
		rotation: o.rotation
	} : (t.ground && (i.y = ti(t.ground.surface, i.x) + t.ground.offset), i);
}
function Gl(e, t, n, r, i, a) {
	let o = p(n, t.point ?? [0, 0]), s;
	if (t.to === "up") s = [o[0], o[1] - 4e3];
	else if (Array.isArray(t.to)) s = t.to;
	else if ("actor" in t.to) s = su(e, t.to.actor, t.to.anchor, i, a.get(t.to.actor));
	else {
		let n = t.to, r = e.props.find((e) => e.id === n.prop);
		if (!r) return;
		s = p(uu(Vl(e, r, i, a)), n.point ?? [0, 0]);
	}
	let c = o;
	if (t.cut !== void 0 && i >= t.cut) {
		let e = (i - t.cut) / .35;
		if (e >= 1) return;
		c = [o[0] + (s[0] - o[0]) * e, o[1] + (s[1] - o[1]) * e];
	}
	let l = s[0] - c[0], u = s[1] - c[1], d = Math.hypot(l, u);
	if (d < 1) return;
	let f = t.length ?? d, m = l / d, h = u / d, g = -h, _ = m, v = Math.max(0, f - d), y = t.coils ?? 0, b = (t.radius ?? 7) * Math.max(.25, Math.min(1, f / d)), x = Math.max(12, Math.ceil(y * 14), Math.ceil(d / 12)), S = [];
	for (let e = 0; e <= x; e++) {
		let t = e / x, n = v * .5 * 4 * t * (1 - t), i = c[0] + l * t, a = c[1] + u * t + n;
		if (y > 0) {
			let e = t * y * Math.PI * 2, n = b * .6 * Math.cos(e), r = b * Math.sin(e);
			i += m * n + g * r, a += h * n + _ * r;
		}
		let o = p(r, [i, a]);
		S.push(`${Math.round(o[0] * 10) / 10} ${Math.round(o[1] * 10) / 10}`);
	}
	return `M${S.join(" L")}`;
}
//#endregion
//#region ../../../../../../private/tmp/pencil-animestudio-source/packages/core/src/scene/actorPose.ts
var Kl = /* @__PURE__ */ new Set();
function ql(e, t, n) {
	let r;
	for (let i of e.props) for (let e of i.grabs) if (!(e.actor !== t.id || n < e.start || n >= e.end)) for (let n of [e.anchor, ...e.also ?? []]) {
		let e = t.rig.anchors[n];
		if (e) for (let i of t.rig.parts) {
			if (i.type !== "switch" || i.bone !== e.bone) continue;
			let t = n in i.variants ? n : "grip" in i.variants ? "grip" : void 0;
			t && ((r ??= {})[i.id] = t);
		}
	}
	return r;
}
function Jl(e, t, n, r) {
	let i = Su(t, n), a = r === void 0 ? au(e, t, n) : r ?? void 0, o = d(i), s, c, l = t.mounts ? void 0 : ml(t, i), u = Yl.has(t) ? void 0 : dc(Xl(e, t), n), f = l;
	if (u) {
		f = { ...l };
		for (let [e, t] of Object.entries(u)) f[e] = [(l?.[e]?.[0] ?? 0) + t, l?.[e]?.[1] ?? 0];
	}
	let p = Ql(e, t, n), m = () => ({
		time: n,
		clips: t.clips,
		tracks: t.tracks,
		seed: t.seed,
		clock: t.clock,
		aim: s,
		ikOffset: f,
		...t.rig.controls.side ? { controls: { side: i[0] * i[3] - i[1] * i[2] < 0 ? "left" : "right" } } : {},
		variants: ql(e, t, n),
		...a ? { face: a } : {},
		...p ? { faceFree: p } : {}
	});
	if (!Kl.has(t)) {
		Kl.add(t);
		try {
			s = sl(e, t, n, o), c = fl(e, t, n, o, {
				pose: () => Ks(t.rig, m()),
				ikOffset: f
			});
		} finally {
			Kl.delete(t);
		}
	}
	let h = Rl(e, t, n);
	if (h) for (let [e, t] of Object.entries(h)) c?.[e]?.weight || ((c ??= {})[e] = t);
	return Ks(t.rig, {
		...m(),
		ikTarget: c
	});
}
var Yl = /* @__PURE__ */ new Set();
function Xl(e, t) {
	if (t.footLock !== void 0) return t.footLock ?? void 0;
	if (t.def.footLock === !1 || !t.rig.ik.length) {
		t.footLock = null;
		return;
	}
	if (Yl.has(t)) return;
	let n = [...Kl], r = [...fu];
	Kl.clear(), fu.clear(), Yl.add(t);
	try {
		let n = Math.ceil(e.duration * 60) + 1;
		t.footLock = mu(() => uc(t, n, (n) => {
			let r = Su(t, n), i = bu(t, n);
			return {
				pose: Jl(e, t, n, null),
				placement: r,
				rotation: i.rotation ?? 0,
				opacity: i.opacity ?? 1,
				ground: t.mounts ? void 0 : ml(t, r)
			};
		})) ?? null;
	} finally {
		Yl.delete(t), Kl.clear(), fu.clear();
		for (let e of n) Kl.add(e);
		for (let e of r) fu.add(e);
	}
	return t.footLock ?? void 0;
}
var Zl = .35;
function Ql(e, t, n) {
	let r = t.rig.rig3d;
	if (!r?.clear.length) return;
	let i = (e, n) => {
		for (let r = e; r >= 0; r = t.rig.bones[r].parent) if (r === n) return !0;
		return !1;
	}, a;
	for (let o of e.props) for (let e of o.grabs) {
		if (e.actor !== t.id || n <= e.start - Zl || n >= e.end + Zl) continue;
		let o = e.fit?.[0] && "anchor" in e.fit[0] ? t.rig.anchors[e.fit[0].anchor]?.bone : void 0;
		if (o !== void 0) for (let s of [e.anchor, ...e.also ?? []]) {
			let c = t.rig.anchors[s]?.bone;
			if (c === void 0) continue;
			let l = r.clear.findIndex((e) => i(c, e.lower) && e.keepOut.some((e) => i(o, r.keepOut[e].bone)));
			if (l < 0) continue;
			let u = v(n < e.start ? (n - (e.start - Zl)) / Zl : n > e.end ? 1 - (n - e.end) / Zl : 1, 0, 1);
			(a ??= r.clear.map(() => 0))[l] = Math.max(a[l], u * u * (3 - 2 * u));
		}
	}
	return a;
}
var $l = /* @__PURE__ */ new Set();
function eu(e, t) {
	if (t.rig.physics.length === 0) return;
	if (t.bake) return t.bake;
	if ($l.has(t)) return;
	let n = [...Kl], r = [...fu];
	Kl.clear(), fu.clear(), $l.add(t);
	try {
		let n = t.rig.rig3d?.clear.length ? tu(e, t) : void 0;
		t.bake = mu(() => Qs(t.rig, {
			duration: e.duration,
			poseAt: (r) => n ? n.step(r) : Jl(e, t, r),
			placementAt: (e) => Su(t, e)
		})), n && t.bake.samples.length && (t.faceBake = n.bake(t.bake.rate));
	} finally {
		$l.delete(t), Kl.clear(), fu.clear();
		for (let e of n) Kl.add(e);
		for (let e of r) fu.add(e);
	}
	return t.bake;
}
function tu(e, t) {
	let n = [], r;
	return {
		step(i) {
			let a = Jl(e, t, i, r ? {
				arms: r.arms,
				dt: i - r.t
			} : null), o = a.frame3d?.face, s = o?.some((e) => e.turn[0] || e.turn[1]) ? o : void 0;
			return r = s && {
				arms: s,
				t: i
			}, n.push(s), a;
		},
		bake: (e) => ({
			rate: e,
			arms: n
		})
	};
}
var nu = 60, ru = /* @__PURE__ */ new Set();
function iu(e, t) {
	if (!t.rig.rig3d?.clear.length) return;
	if (t.faceBake) return t.faceBake;
	if (t.rig.physics.length) return eu(e, t), t.faceBake;
	if (ru.has(t)) return;
	let n = [...Kl], r = [...fu];
	Kl.clear(), fu.clear(), ru.add(t);
	try {
		let n = tu(e, t), r = Math.ceil(e.duration * nu) + 1;
		mu(() => {
			for (let e = 0; e < r; e++) n.step(e / nu);
		}), t.faceBake = n.bake(nu);
	} finally {
		ru.delete(t), Kl.clear(), fu.clear();
		for (let e of n) Kl.add(e);
		for (let e of r) fu.add(e);
	}
	return t.faceBake;
}
function au(e, t, n) {
	let r = iu(e, t);
	if (!r?.arms.length) return;
	let i = v(Math.floor(n * r.rate + 1e-6), 0, r.arms.length - 1) - 1, a = i >= 0 ? r.arms[i] : void 0;
	return a && {
		arms: a,
		dt: n - i / r.rate
	};
}
function ou(e, t, n) {
	let r = vu(e, t, n), i = Jl(e, t, r);
	return qs(t.rig, i, $s(eu(e, t), r)), i;
}
function su(e, t, n, r, i) {
	let a = e.actors.find((e) => e.id === t);
	if (!a) throw new V(`unknown actor "${t}"`);
	let o = a.rig.anchors[n];
	if (!o) throw new Er(`unknown anchor "${n}"`);
	let s = p(u((i ?? ou(e, a, r)).world[o.bone], a.rig.bones[o.bone].setupWorldInv), o.at);
	return p(Su(a, r), s);
}
function cu(e, t, n, r, i) {
	let a = e.actors.find((e) => e.id === t), o = a?.rig.anchors[n];
	if (!a || !o?.turn) return 0;
	let s = i ?? ou(e, a, r), c = u(Su(a, r), u(s.world[o.bone], a.rig.bones[o.bone].setupWorldInv)), l = c[0] * c[3] - c[1] * c[2] < 0, d = Math.atan2(c[1], l ? -c[0] : c[0]) * 180 / Math.PI;
	return (l ? -d : d) * o.turn;
}
//#endregion
//#region ../../../../../../private/tmp/pencil-animestudio-source/packages/core/src/scene/placement.ts
function lu(e, t, n) {
	let r = Yi(t), i = (t) => e[t] ? se(e[t], n) : r[t], a = i("scale");
	return {
		x: i("x"),
		y: i("y"),
		rotation: i("rotation"),
		scale: Array.isArray(a) ? [a[0], a[1]] : [a, a],
		opacity: i("opacity"),
		flip: !!i("flip"),
		z: i("z")
	};
}
var uu = (e) => f(e.x, e.y, e.rotation, e.scale[0] * (e.flip ? -1 : 1), e.scale[1]), du = /* @__PURE__ */ new WeakMap(), fu = /* @__PURE__ */ new Set(), pu = 0;
function mu(e) {
	pu++;
	try {
		return e();
	} finally {
		pu--;
	}
}
function hu(e, t, n) {
	if (t.timing) {
		let r = n * e.fps, i = gu(t, r);
		return i.twos > 1 ? (i.frame + Math.floor((r - i.frame) / i.twos + 1e-6) * i.twos) / e.fps : n;
	}
	let r = t.twos;
	return r > 1 ? Math.floor(n * e.fps / r + 1e-6) * r / e.fps : n;
}
function gu(e, t) {
	let n = e.timing;
	if (!n) return {
		frame: 0,
		twos: e.twos
	};
	let r = n[0];
	for (let e of n) if (e.frame <= t + 1e-6) r = e;
	else break;
	return r;
}
function _u(e, t) {
	return gu(e, t).twos;
}
var vu = (e, t, n) => pu > 0 ? n : hu(e, t, n);
function yu(e, t, n) {
	let r = D(e.id), i = (e) => .7 * k(r + e * 7919 >>> 0, n * .35) + .3 * k(r + e * 7919 + 1 >>> 0, n * .9);
	return {
		x: i(0) * 1.2 * t,
		y: i(1) * .8 * t,
		rotation: i(2) * .35 * t
	};
}
function bu(e, t) {
	let n = du.get(e), r = n ? vu(n, e, t) : t, i = lu(e.placement, e.def, r);
	e.ground && (i.y = ti(e.ground.surface, i.x) + e.ground.offset + (e.ground.lift ? se(e.ground.lift, r) : 0));
	let a = e.mounts ? xu(e, i, r) : i, o = n && pu === 0 ? e.holds : 0;
	if (!(o > 0)) return a;
	let s = yu(e, o, r);
	return {
		...a,
		x: a.x + s.x,
		y: a.y + s.y,
		rotation: a.rotation + s.rotation
	};
}
function xu(e, t, n) {
	let r = e.mounts, i = -1;
	for (let e = 0; e < r.length; e++) r[e].t <= n && (i = e);
	if (i < 0) return t;
	let a = du.get(e);
	if (!a || fu.has(e)) return t;
	let o = (e) => {
		if (!e?.on) return t;
		let r = a.actors.find((t) => t.id === e.on);
		if (!r) return t;
		let i = bu(r, n), o = su(a, r.id, e.anchor, n), s = {
			...t,
			rotation: t.rotation + i.rotation,
			flip: e.own ? t.flip : i.flip
		}, c = p(uu({
			...s,
			x: 0,
			y: 0
		}), e.point);
		return {
			...s,
			x: o[0] - c[0],
			y: o[1] - c[1]
		};
	};
	fu.add(e);
	try {
		let e = r[i], t = o(e), a = e.blend > 0 ? s("sineInOut")(v((n - e.t) / e.blend, 0, 1)) : 1;
		if (a >= 1) return t;
		let c = o(r[i - 1]);
		return {
			...t,
			x: _(c.x, t.x, a),
			y: _(c.y, t.y, a),
			rotation: _(c.rotation, t.rotation, a),
			flip: a < .5 ? c.flip : t.flip
		};
	} finally {
		fu.delete(e);
	}
}
function Su(e, t) {
	return uu(bu(e, t));
}
//#endregion
//#region ../../../../../../private/tmp/pencil-animestudio-source/packages/core/src/scene/compile.ts
function Cu(e, t) {
	let n = /* @__PURE__ */ new Map(), r = v(e.animation?.smear ?? 0, 0, 1), i = v(e.animation?.arcs ?? 0, 0, 1), a = v(e.animation?.boil ?? 0, 0, 1), o = {
		twos: Xi(e.animation?.twos, 1),
		holds: v(e.animation?.holds ?? 0, 0, 1),
		...r > 0 ? { smear: r } : {},
		...i > 0 ? { arcs: i } : {},
		...a > 0 ? { boil: a } : {}
	}, s = /* @__PURE__ */ new Map(), c = /* @__PURE__ */ new Set(), l = /* @__PURE__ */ new Map(), u = (e.actors ?? []).map((r, i) => {
		let a = `actors[${i}] (${r.id})`, c = t.characters[r.character];
		if (!e.characters[r.character]) throw new V(`character "${r.character}" is not declared in "characters"`, a);
		if (!c) throw new V(`character document "${r.character}" was not provided`, a);
		let l;
		try {
			l = zr(c, {
				palette: r.palette,
				idPrefix: `${r.id}`
			});
		} catch (e) {
			throw new V(e.message, `${a} → ${r.character}`);
		}
		n.set(r.id, l);
		let u = Yi(r);
		return s.set(r.id, {
			placement: Object.fromEntries(_s.map((e) => [e, new Ii(u[e])])),
			channels: /* @__PURE__ */ new Map(),
			look: /* @__PURE__ */ new Map(),
			clips: [],
			mounts: [],
			reach: /* @__PURE__ */ new Map()
		}), {
			id: r.id,
			def: r,
			rig: l,
			seed: typeof r.seed == "string" ? D(r.seed) : r.seed ?? D(r.id),
			clock: e.clock ?? 0,
			twos: Xi(r.twos, o.twos),
			holds: v(r.holds ?? o.holds, 0, 1),
			...$i(r) ? { composite: $i(r) } : {},
			clips: [],
			tracks: [],
			placement: {},
			look: {}
		};
	}), d = new Set(u.map((e) => e.id)), f = new Set((e.props ?? []).map((e) => e.id)), p = {};
	for (let t of e.world?.surfaces ?? []) p[t.id] = ei(t);
	let m = (e.props ?? []).map((e, t) => {
		let n;
		if (e.ground) {
			let r = p[e.ground.surface];
			if (!r) throw new V(`unknown surface "${e.ground.surface}"`, `props[${t}].ground`);
			n = {
				surface: r,
				offset: e.ground.offset ?? 0
			};
		}
		let r = {
			...e,
			art: Jt(e.art),
			...e.back === void 0 ? {} : { back: Jt(e.back) }
		}, i = $i(e, e.art);
		return {
			id: e.id,
			def: r,
			markup: r.art,
			placement: {},
			grabs: [],
			impulses: [],
			ground: n,
			...i ? { composite: i } : {}
		};
	}), h = new Map(m.map((e) => {
		let t = Yi(e.def);
		return [e.id, Object.fromEntries(_s.map((e) => [e, new Ii(t[e])]))];
	})), g = (e) => typeof e == "number" ? [e, 0] : [e[0], e[1]], _ = (e.layers ?? []).map((e) => {
		let t = $i(e, e.art);
		return {
			id: e.id,
			def: {
				...e,
				art: Jt(e.art)
			},
			placement: {},
			...e.scroll === void 0 ? {} : { scroll: {
				initial: g(e.scroll),
				keys: []
			} },
			...t ? { composite: t } : {}
		};
	}), y = new Map(_.map((e) => {
		let t = Yi(e.def);
		return [e.id, Object.fromEntries(_s.map((e) => [e, new Ii(t[e])]))];
	})), b = (t, n) => {
		let r = [
			...e.actors ?? [],
			...e.props ?? [],
			...e.layers ?? []
		].find((e) => e.id === t);
		if (!r) throw new V(`focus target "${t}" is not an actor, prop or layer`, n);
		return r.parallax ?? 1;
	}, x = e.camera ?? {}, S = {
		x: new Ii(x.x ?? e.width / 2),
		y: new Ii(x.y ?? e.height / 2),
		zoom: new Ii(x.zoom ?? 1),
		rotation: new Ii(x.rotation ?? 0),
		handheld: new Ii(x.handheld ?? 0),
		dolly: new Ii(x.dolly ?? 0),
		focus: new Ii(typeof x.focus == "string" ? b(x.focus, "camera.focus") : x.focus ?? 1),
		blur: new Ii(x.blur ?? 0),
		focusRange: new Ii(x.focusRange ?? .5),
		motionBlur: new Ii(x.motionBlur ?? 0)
	}, C = {};
	for (let t of e.world?.surfaces ?? []) C[t.id] = ei(t);
	let w = (e, t) => {
		let n = C[e];
		if (!n) throw new V(`unknown surface "${e}". Known surfaces: ${Object.keys(C).join(", ") || "none"}.`, t);
		return n;
	};
	u.forEach((e, t) => {
		let n = e.def.ground;
		if (!n) return;
		let r = `actors[${t}].ground`;
		for (let t of n.feet ?? []) if (!e.rig.ik.some((e) => e.id === t)) throw new V(`unknown IK chain "${t}" on "${e.rig.name}"`, r);
		e.ground = {
			surface: w(n.surface, r),
			offset: n.offset ?? 0,
			feet: n.feet ?? []
		};
	});
	let T = e.lighting, E = Yr(T);
	if (E) throw new V(E, "lighting.shading.light");
	let O = /* @__PURE__ */ new Map(), k = (e, t) => {
		if (!T) throw new V(`lighting channel "${e}" used but the scene has no "lighting"`, t);
		let n = O.get(e);
		if (!n) {
			try {
				n = new Ii(Wr(T, e));
			} catch (e) {
				throw new V(e.message, t);
			}
			O.set(e, n);
		}
		return n;
	}, A = (e, t) => {
		let r = s.get(e), i = r.channels.get(t);
		if (!i) {
			let a = n.get(e);
			i = new Ii(Li(a, Pr(a, t))), r.channels.set(t, i);
		}
		return i;
	};
	for (let [t, r] of Object.entries(e.tracks ?? {})) {
		let e = `tracks["${t}"]`, i = t.split("."), a = re(r).map((e) => ({
			t: e.t,
			v: e.v,
			ease: e.ease
		}));
		if (i[0] === "camera" && i.length === 2 && vs.includes(i[1])) S[i[1]].push(...a);
		else if (i[0] === "actors" && d.has(i[1])) {
			let t = i.slice(2).join(".");
			if (_s.includes(t)) s.get(i[1]).placement[t].push(...a);
			else try {
				let r = n.get(i[1]), o = Pr(r, t);
				if (o.kind === "control") for (let t of a) Qi(r, o.name, t.v, e);
				A(i[1], t).push(...a);
			} catch (t) {
				throw t instanceof V ? t : new V(t.message, e);
			}
		} else if (i[0] === "props" && f.has(i[1]) && _s.includes(i[2])) h.get(i[1])[i[2]].push(...a);
		else if (i[0] === "layers" && y.has(i[1]) && _s.includes(i[2])) y.get(i[1])[i[2]].push(...a);
		else if (i[0] === "lights" || i[0] === "lighting") k(t, e).push(...a);
		else throw new V("unknown channel. Use camera.(x|y|zoom|rotation|handheld|dolly|focus|blur|focusRange|motionBlur), actors.<id>.<placement|character channel>, props.<id>.<placement>, layers.<id>.<placement>, lights.<id>.<prop> or lighting.<section>.<prop>.", e);
	}
	let j = [], M = [], N = [], ee = [], P = [], F = [], te = [], ne = [], L = [], ie = [], ae = [], R = (e.script ?? []).map((e, t) => ({
		a: e,
		i: t
	})).sort((e, t) => e.a.at - t.a.at || e.i - t.i), z = (t, n, r, i, a) => {
		let o = e.audio?.[t];
		if (o === void 0) throw new V(`unknown audio "${t}" (declare it in "audio")`, i);
		te.push({
			id: t,
			src: o,
			start: n,
			volume: r,
			...a
		});
	}, oe = [], se = [], ce = {
		doc: e,
		assets: t,
		rigCache: n,
		actorBuffers: s,
		walkClips: c,
		fallen: l,
		actors: u,
		actorIds: d,
		propIds: f,
		props: m,
		layers: _,
		speedOf: g,
		depthOf: b,
		cameraBuffers: S,
		lightingBuffer: k,
		channelBuffer: A,
		audioEvent: z,
		shakes: j,
		cameraSegments: M,
		punches: N,
		transitions: ee,
		fx: P,
		particles: F,
		afterimages: ne,
		stretches: L,
		smearSpans: ie,
		timings: ae,
		walksIn3d: oe,
		walkSpans: se
	}, le = [];
	for (let { a: e, i: t } of R) {
		let n = `script[${t}] (${e.action})`;
		try {
			ys(ce, e, n);
		} catch (e) {
			le.push({
				index: t,
				error: e instanceof V ? e : new V(e.message, n)
			});
		}
	}
	if (le.length === 1) throw le[0].error;
	if (le.length > 1) {
		let e = le.sort((e, t) => e.index - t.index).flatMap((e) => e.error.problems);
		throw new V(`${e.length} errors in the script:\n${e.map((e) => `  - ${e.path}: ${e.message}`).join("\n")}`, void 0, e);
	}
	let ue = [], de = (e) => `${+e.start.toFixed(3)}–${+e.end.toFixed(3)} s`;
	for (let [e, t] of se.entries()) for (let n of se.slice(0, e)) {
		if (n.actor !== t.actor || !(t.start < n.end - 1e-6 && n.start < t.end - 1e-6)) continue;
		let [e, r] = n.start <= t.start ? [n, t] : [t, n];
		ue.push({
			path: r.path,
			message: `walkTo of "${t.actor}" (${de(r)}) overlaps ${e.path.replace(/ \(.*\)$/, "")} (${de(e)}): the later walk takes over at ${+r.start.toFixed(3)} s from wherever the earlier one has got to. Start it when the first one ends, or shorten the first (its "duration", or a higher "speed").`
		});
	}
	for (let { actor: e, walk: t, from: r, to: i } of oe) {
		let a = n.get(e).rig3d, o = n.get(e), c = s.get(e).channels.get("controls.view"), l = "view" in o.controls ? Li(o, Pr(o, "controls.view")) : void 0, u = 0;
		for (let e = 0; e <= 8; e++) u += Gi(a, c ? c.valueAt(r + (i - r) * e / 8) : l);
		let d = t.speed / (u / 9), f = Math.min(d, Math.max(Hi, t.speed));
		t.speed = f, d / f > 1.001 && (t.stride = Math.min(Wi, d / f));
	}
	if (ae.length) {
		let t = (t) => Math.round(t * e.fps), n = (e) => {
			let n = o.twos;
			for (let r of ae) r.actor === void 0 && r.hold === void 0 && t(r.at) <= e && (n = r.twos);
			return n;
		};
		for (let r of u) {
			let i = ae.filter((e) => e.actor === r.id && e.hold === void 0), a = ae.filter((e) => e.actor === r.id && e.hold !== void 0).map((n) => [t(n.at), t(n.at) + Math.max(1, Math.round(n.hold * e.fps))]), o = [...new Set([
				0,
				...ae.filter((e) => e.actor === void 0 || e.actor === r.id).map((e) => t(e.at)),
				...a.map((e) => e[1])
			])].sort((e, t) => e - t), s = [];
			for (let e of o) {
				let o;
				for (let n of i) t(n.at) <= e && (o = n.twos);
				o ??= r.def.twos === void 0 ? n(e) : Xi(r.def.twos, 1);
				let c = a.find((t) => t[0] <= e && e < t[1]);
				c && (o = c[1] - c[0]), (!s.length || s[s.length - 1].twos !== o) && s.push({
					frame: e,
					twos: o
				});
			}
			r.twos = s[0].twos, s.length > 1 && (r.timing = s);
		}
	}
	for (let t of ne) {
		if (t.spacing > 0) continue;
		let n = u.find((e) => e.id === t.actor);
		t.spacing = Math.max(2, _u(n, Math.round(t.start * e.fps))) / e.fps;
	}
	for (let e of _) e.scroll?.keys.sort((e, t) => e.t - t.t);
	for (let e of u) {
		let t = s.get(e.id);
		e.clips = t.clips, e.tracks = [...t.channels.entries()].flatMap(([t, n]) => {
			let r = n.build();
			return r ? [{
				channel: t,
				ref: Pr(e.rig, t),
				track: r
			}] : [];
		});
		for (let n of _s) {
			let r = t.placement[n].build();
			r && (e.placement[n] = r);
		}
		for (let [n, r] of t.look) {
			let t = r.build();
			t && (e.look[n] = t);
		}
		if (t.lift && e.ground) {
			let n = t.lift.build();
			n && (e.ground.lift = n);
		}
		t.mounts.length && (e.mounts = [...t.mounts].sort((e, t) => e.t - t.t)), t.reach.size && (e.reach = Object.fromEntries([...t.reach].map(([e, t]) => [e, [...t].sort((e, t) => e.t - t.t)])));
	}
	for (let e of m) for (let t of _s) {
		let n = h.get(e.id)[t].build();
		n && (e.placement[t] = n);
	}
	for (let e of _) for (let t of _s) {
		let n = y.get(e.id)[t].build();
		n && (e.placement[t] = n);
	}
	let fe = {};
	for (let e of vs) fe[e] = S[e].build() ?? I([{
		t: 0,
		v: S[e].initial ?? 0
	}]);
	let pe = {
		doc: e,
		lighting: T ? {
			def: T,
			tracks: Object.fromEntries([...O.entries()].flatMap(([e, t]) => {
				let n = t.build();
				return n ? [[e, n]] : [];
			}))
		} : void 0,
		width: e.width,
		height: e.height,
		fps: e.fps,
		duration: e.duration,
		background: e.background,
		defs: (T ? Kr : "") + u.map((e) => e.rig.defs).join(""),
		layers: _,
		actors: u,
		props: m,
		camera: fe,
		shakes: j,
		cameraSegments: M.sort((e, t) => e.start - t.start),
		punches: N,
		bounds: x.bounds ? {
			minX: x.bounds[0],
			minY: x.bounds[1],
			maxX: x.bounds[2],
			maxY: x.bounds[3]
		} : void 0,
		transitions: ee,
		surfaces: C,
		fx: P,
		particles: F,
		audio: te.sort((e, t) => e.start - t.start),
		animation: o,
		...ne.length ? { afterimages: ne } : {},
		...L.length ? { stretches: L } : {},
		...ie.length ? { smearSpans: ie } : {},
		...ue.length ? { warnings: ue } : {}
	};
	for (let e of u) du.set(e, pe);
	return pe;
}
//#endregion
//#region ../../../../../../private/tmp/pencil-animestudio-source/packages/core/src/sceneParticles.ts
var wu = .6, Tu = .04;
function Eu(e, t, n, r, i) {
	let a = [];
	return e.particles.forEach((o, s) => {
		if (n < o.start || n > is(o)) return;
		let c = o.settings, l = o.actor ? e.actors.find((e) => e.id === o.actor) : void 0, d = o.prop ? e.props.find((e) => e.id === o.prop) : void 0, f = (t, n) => {
			if (l) {
				let r = Su(l, t), i = r[0] * r[3] - r[1] * r[2] < 0, a = p(r, [0, 0]), s = o.anchor ?? "origin", c = a;
				if (s === "body" && !l.rig.anchors.body) {
					if (l.rig.anchors.head) {
						let r = su(e, l.id, "head", t, n);
						c = [a[0] + (r[0] - a[0]) * wu, a[1] + (r[1] - a[1]) * wu];
					}
				} else s !== "origin" && (c = su(e, l.id, s, t, n));
				return {
					at: [c[0] + o.offset[0] * (i ? -1 : 1), c[1] + o.offset[1]],
					flip: i
				};
			}
			if (d) {
				let n = Vl(e, d, t);
				return {
					at: [n.x + o.offset[0], n.y + o.offset[1]],
					flip: !1
				};
			}
			return {
				at: [o.x, o.y],
				flip: !1
			};
		}, m = (t) => {
			if (!l && !d) return [0, 0];
			let n = (t) => l ? p(Su(l, t), [0, 0]) : (() => {
				let n = Vl(e, d, t);
				return [n.x, n.y];
			})(), r = n(t - Tu), i = n(t);
			return [(i[0] - r[0]) / Tu, (i[1] - r[1]) / Tu];
		}, h = (e) => {
			if (c.space === "screen") return {
				at: [o.x, o.y],
				velocity: [0, 0],
				flip: !1
			};
			if (c.space === "local") return {
				at: [0, 0],
				velocity: m(e),
				flip: f(e).flip
			};
			let t = f(e);
			return {
				at: t.at,
				velocity: m(e),
				flip: t.flip
			};
		}, g;
		if (c.space === "world") g = Lc(e, t, 1);
		else if (c.space === "local") {
			let i = f(n, l ? r.get(l.id) : void 0).at;
			g = u(Lc(e, t, 1), [
				1,
				0,
				0,
				1,
				i[0],
				i[1]
			]);
		}
		let _ = ps(o, n, h, Du(g, e.width, e.height));
		if (!_) return;
		let v;
		if (o.z !== void 0) v = o.z;
		else if (l) v = i(l.id).z + (c.layer === "behind" ? -.01 : .5);
		else if (d) v = Vl(e, d, n, r).z + (c.layer === "behind" ? -.01 : .01);
		else if (c.layer === "behind") {
			let t = e.actors.map((e) => i(e.id)).filter((e) => e.opacity > .01).map((e) => e.z);
			v = t.length ? Math.min(...t) - .02 : 0;
		} else v = 999;
		a.push({
			z: v,
			node: {
				kind: "markup",
				key: `particles-${s}`,
				...g ? { transform: g } : {},
				markup: Jt(_)
			}
		});
	}), a;
}
function Du(e, t, n) {
	if (!e) return [
		0,
		0,
		t,
		n
	];
	let r = d(e), i = [
		[0, 0],
		[t, 0],
		[0, n],
		[t, n]
	].map((e) => p(r, e)), a = i.map((e) => e[0]), o = i.map((e) => e[1]);
	return [
		Math.min(...a),
		Math.min(...o),
		Math.max(...a),
		Math.max(...o)
	];
}
//#endregion
//#region ../../../../../../private/tmp/pencil-animestudio-source/packages/core/src/transitions.ts
function Ou(e, t) {
	let n = s("sineInOut"), r = v(t, 0, 1);
	return n(e === "out" ? r : e === "in" ? 1 - r : r < .5 ? r * 2 : (1 - r) * 2);
}
function ku(e) {
	let { width: t, height: n, coverage: r } = e;
	if (r <= .001) return "";
	switch (e.type) {
		case "fade": return `<rect width="${t}" height="${n}" fill="${e.color}" opacity="${j(r)}"/>`;
		case "flash": return `<rect width="${t}" height="${n}" fill="${e.color}" opacity="${j(r)}" style="mix-blend-mode:screen"/>`;
		case "iris": {
			let i = Math.max(...[
				[0, 0],
				[t, 0],
				[0, n],
				[t, n]
			].map(([t, n]) => Math.hypot(t - e.center[0], n - e.center[1]))), a = Math.max(0, (1 - r) * i);
			return `<mask id="iris-${e.id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${t}" height="${n}"><rect width="${t}" height="${n}" fill="#fff"/><circle cx="${j(e.center[0])}" cy="${j(e.center[1])}" r="${j(a)}" fill="#000"/></mask><rect width="${t}" height="${n}" fill="${e.color}" mask="url(#iris-${e.id})"/>`;
		}
		case "wipe": {
			let i = e.direction === "left" || e.direction === "right", a = i ? t : n, o = r * a, s = e.direction === "right" || e.direction === "down", c;
			return c = e.uncovering ? s ? a - o : 0 : s ? 0 : a - o, i ? `<rect x="${j(c)}" y="0" width="${j(o)}" height="${n}" fill="${e.color}"/>` : `<rect x="0" y="${j(c)}" width="${t}" height="${j(o)}" fill="${e.color}"/>`;
		}
	}
}
//#endregion
//#region ../../../../../../private/tmp/pencil-animestudio-source/packages/core/src/scene/smears.ts
var Au = .9, ju = [.15, .6], Mu = [.3, 1], Nu = [.5, 2];
function Pu(e, t, n) {
	let r = 1 / Math.sqrt(n), [i, a] = t, o = n * i * i + r * a * a, s = (n - r) * i * a, c = n * a * a + r * i * i;
	return [
		o,
		s,
		s,
		c,
		e[0] - (o * e[0] + s * e[1]),
		e[1] - (s * e[0] + c * e[1])
	];
}
var Fu = (e, [t, n]) => v((e - t) / (n - t), 0, 1);
function Iu(e, t, n, r, i, a) {
	let o = Math.hypot(n[0], n[1]);
	if (!(o > 0) || !(r > 0)) return;
	let s = 1 + e * Au * Fu(o / r, i);
	if (!(s > 1)) return;
	let c = [n[0] / o, n[1] / o];
	return {
		m: Pu([t[0] + c[0] * a, t[1] + c[1] * a], c, s),
		f: s
	};
}
function Lu(e, t) {
	let n = 0, r = 0;
	for (let i of e.bones) {
		let e = t.world[i.index];
		for (let t of [e[5], e[1] * i.length + e[5]]) n = Math.min(n, t), r = Math.max(r, t);
	}
	return r - n;
}
function Ru(e, t, n, r) {
	return e.bones.map((e) => {
		let i = t.world[e.index], a = n.world[e.index], o = p(i, [e.length, 0]), s = p(a, [e.length, 0]), c = Math.hypot(...m(r, [o[0] - i[4], o[1] - i[5]]));
		if (!(c > 1e-6)) return 0;
		let l = Math.hypot(...m(r, [i[4] - a[4], i[5] - a[5]])), u = Math.hypot(...m(r, [o[0] - s[0], o[1] - s[1]]));
		return Fu(Math.max(l, u) / c, Mu);
	});
}
function zu(e) {
	switch (e.type) {
		case "rigid":
		case "switch":
		case "morph": return [e.bone];
		case "hose": return e.bones;
		case "skinned": return e.influences;
		case "hull": return e.points.map((e) => e.bone);
		case "solid": return [];
	}
}
var Bu = [
	{
		u: 1 / 3,
		ghosts: 2,
		k: 1,
		opacity: .3
	},
	{
		u: 1 / 2,
		ghosts: 1,
		k: 1,
		opacity: .45
	},
	{
		u: 2 / 3,
		ghosts: 2,
		k: 2,
		opacity: .45
	}
];
function Vu(e, t, n, r, i, a) {
	let o = t.rig, s = o.bones.map(() => 0), c = [], l = /* @__PURE__ */ new Map();
	for (let e of o.parts) {
		let t = 0;
		for (let n of zu(e)) t = Math.max(t, i[n]);
		if (t > 0) {
			l.set(e.id, t);
			for (let n of zu(e)) s[n] = Math.max(s[n], t);
		}
	}
	if (!l.size) return {
		ghosts: c,
		boneQ: s
	};
	for (let i of Bu) {
		let o = /* @__PURE__ */ new Map();
		for (let [e, t] of l) (t < .5 ? 1 : 2) === i.ghosts && o.set(e, i.opacity * a * t);
		if (!o.size) continue;
		let s = r + i.u * (n - r);
		c.push({
			k: i.k,
			of: i.ghosts,
			opacity: i.opacity,
			time: s,
			pose: mu(() => ou(e, t, s)),
			parts: o
		});
	}
	return {
		ghosts: c,
		boneQ: s
	};
}
function Hu(e, t, n, r) {
	let i = [];
	for (let a of t) {
		let t = `${n}g${a.k}-`;
		for (let n of Yc(e, a.pose, t, (e) => a.parts.has(e) && (!r || r(e)))) {
			let e = a.parts.get(n.key.slice(t.length)) ?? 1;
			i.push({
				...n,
				opacity: (n.opacity ?? 1) * e
			});
		}
	}
	return i;
}
//#endregion
//#region ../../../../../../private/tmp/pencil-animestudio-source/packages/core/src/scene/evaluate.ts
function Uu(e, t) {
	let n = Nc(e, t), r = 1 / e.fps, i = n.motionBlur > 0 ? Nc(e, Math.max(0, t - r)) : null, a = (e, t, r) => {
		let a = Oc(n, e), o = 0, s = 0;
		if (i && r && (o = Math.abs(t[4] - r[4]) * n.motionBlur * .5, s = Math.abs(t[5] - r[5]) * n.motionBlur * .5), !(a <= 0 && o <= 0 && s <= 0)) return kc(Math.hypot(a, o), Math.hypot(a, s));
	}, o = [], s = 0, c = [];
	for (let l of e.layers) {
		let d = l.def.parallax ?? 1, f = lu(l.placement, l.def, t), p = Lc(e, n, d), m = u(p, uu(f)), h = (e, t) => {
			if (!l.scroll) return e;
			let n = wi(l.scroll.initial, l.scroll.keys, Math.max(0, t));
			return u(e, [
				1,
				0,
				0,
				1,
				n[0],
				n[1]
			]);
		}, g = h(m, t), _ = i ? h(u(Lc(e, i, d), uu(lu(l.placement, l.def, t - r))), t - r) : null, v = l.def.tile, y = [{
			kind: "markup",
			key: `layer-${l.id}`,
			transform: g,
			opacity: f.opacity < 1 ? f.opacity : void 0,
			filter: a(d, g, _),
			markup: v && (v.x || v.y) ? Ei(`tile-${l.id}`, l.def.art, g, [v.x, v.y], e.width, e.height) : l.def.art
		}];
		wl(l.composite, `layer-${l.id}`, y, p, m, c), o.push({
			z: f.z,
			order: s++,
			node: y[0]
		});
	}
	let l = e.lighting ? Gr(e.lighting.def, e.lighting.tracks, t) : null, f = l ? Qr(l, (t) => Lc(e, n, t)) : [], m = l ? Jr(l, f) : void 0, h = /* @__PURE__ */ new Map(), g = e.animation.smear ?? 0, _ = /* @__PURE__ */ new Map(), v = /* @__PURE__ */ new Map(), y = /* @__PURE__ */ new Map(), b = e.animation.boil ?? 0, x = "", S = !!(l?.shading.crowd && e.actors.filter((e) => e.def.shading !== !1 && bu(e, t).opacity > .01 && e.rig.anchors.head).length > l.shading.crowd), C = /* @__PURE__ */ new Set();
	for (let d of e.actors) {
		let f = d.def.parallax ?? 1, w = ou(e, d, t);
		h.set(d.id, w);
		let T = bu(d, t), E = Lc(e, n, f), D = u(E, uu(T)), O = i ? u(Lc(e, i, f), Su(d, t - r)) : null, k, A = e.smearSpans ? xl(e, d, hu(e, d, t)) : g;
		if (A > 0) {
			let n = hu(e, d, t), r = d.timing ? n - 1 / e.fps >= -1e-9 ? hu(e, d, n - 1 / e.fps) : -1 : n - d.twos / e.fps;
			if (r >= -1e-9) {
				let t = bu(d, r), i = p(E, [T.x, T.y]), a = p(E, [t.x, t.y]), o = Lu(d.rig, w) * Math.hypot(D[2], D[3]), s = Ru(d.rig, w, ou(e, d, r), D);
				k = {
					amount: A,
					place: uu(T),
					body: Iu(A, i, [i[0] - a[0], i[1] - a[1]], o, ju, .25 * o)?.m,
					...Vu(e, d, n, r, s, A)
				}, _.set(d.id, k);
			}
		}
		let j = e.stretches ? Cl(e, d, w, D, hu(e, d, t)) : void 0, M = j ? k?.body ? u(j, k.body) : j : k?.body;
		M && v.set(d.id, M), j && y.set(d.id, j);
		let N = M ? u(M, D) : D, ee = (e, t) => [...k?.ghosts.length ? Hu(d.rig, k.ghosts, e, t) : [], ...Yc(d.rig, w, e, t)], P = T.z, F = `actor-art-${d.id}`, te = ll(e, d, t);
		if (d.rig.rig3d) {
			let n = w.drawOrder ?? d.rig.drawOrder, r = new Set(d.rig.rig3d.body), i = n.findIndex((e) => "bone" in e && r.has(e.bone));
			for (let r of e.props) for (let e of r.grabs) {
				if (e.actor !== d.id || t < e.start || t >= e.end || e.hang) continue;
				let a = d.rig.anchors[e.anchor]?.bone, o = n.findIndex((e) => "bone" in e && e.bone === a);
				i >= 0 && o >= 0 && o < i && C.add(r.id);
			}
		}
		let ne = new Set(e.props.flatMap((n) => n.grabs.filter((r) => r.actor === d.id && t >= r.start && t < r.end && !C.has(n.id) && !(n.def.back && Vl(e, n, t, h).side === "front")).flatMap((r) => {
			let i = Ll(e, n, r, t)?.behind ?? [];
			return [r.anchor, ...r.also ?? []].filter((e) => !i.includes(e)).map((e) => d.rig.anchors[e]?.bone);
		})).filter((e) => e !== void 0)), re = new Set(ne.size ? d.rig.parts.filter((e) => "bone" in e && ne.has(e.bone)).map((e) => e.id) : []), I = b > 0 ? yl(`actor-${d.id}`, b, hu(e, d, t), e.fps, N) : void 0;
		I && (x += I.def);
		let L = {
			kind: "group",
			key: `actor-${d.id}`,
			id: F,
			transform: N,
			opacity: T.opacity < 1 ? T.opacity : void 0,
			filter: a(f, D, O),
			...I ? { svgFilter: I.ref } : {},
			children: ee(`${d.id}-`, te || re.size ? (e) => !te?.parts.has(e) && !re.has(e) : void 0)
		}, ie = [];
		if (re.size) {
			let e = {
				...L,
				key: `actor-${d.id}-hand`,
				id: void 0,
				children: ee(`${d.id}-h-`, (e) => re.has(e))
			};
			ie.push({
				z: P + .002,
				node: e
			});
		}
		if (te) {
			let e = {
				...L,
				key: `actor-${d.id}-behind`,
				id: void 0,
				children: ee(`${d.id}-b-`, (e) => te.parts.has(e))
			};
			ie.push({
				z: te.z - .001,
				node: e
			});
		}
		if (e.afterimages && ie.push(...bl(e, d, t, E, P, c)), ie.push({
			z: P,
			node: L
		}), d.composite) {
			let e = ie.map((e) => e.node);
			wl(d.composite, `actor-${d.id}`, e, E, D, c), e.forEach((e, t) => ie[t].node = e);
		}
		for (let e of ie) o.push({
			z: e.z,
			order: s++,
			node: e.node
		});
		let ae = l && d.def.shading !== !1 && T.opacity > .01 ? cl(d, w, N) : void 0, R = ae ? (ae[3] - ae[1]) * .7 : 0;
		if (l && ae && R >= l.shading.minHeight) {
			let t = d.rig.anchors.head, n = t ? [t.at[0] * .5, t.at[1] * .5] : [0, -100], r = ie[ie.length - 1].node, i = rl({
				...r,
				id: void 0,
				filter: void 0,
				opacity: void 0,
				blend: void 0
			}), a = Xr(S ? {
				...l,
				shading: {
					...l.shading,
					rimOpacity: 0
				}
			} : l, m, d.id, i, p(D, n), Math.hypot(D[0], D[1]), e.width, e.height, ae), c = a && I ? kr(I.def, `shade-${d.id}`) + a : a;
			c && o.push({
				z: P,
				order: s++,
				node: {
					kind: "markup",
					key: `shade-${d.id}`,
					markup: T.opacity < 1 ? `<g opacity="${T.opacity}">${c}</g>` : c
				}
			});
		}
	}
	for (let l of e.props) {
		let f = l.def.parallax ?? 1, m = Vl(e, l, t, h);
		if (m.opacity <= .001) continue;
		let y = l.grabs.find((e) => t >= e.start && t < e.end), S = y ? e.actors.find((e) => e.id === y.actor) : void 0, w = S ? bu(S, t).z : void 0, T = u(Lc(e, n, f), uu(m)), E = i ? u(Lc(e, i, f), uu(Vl(e, l, t - r))) : null, D = T, O = [];
		if (y && S) {
			let t = _.get(y.actor), r = v.get(y.actor);
			r && (D = u(r, T));
			let i = S.rig.anchors[y.anchor]?.bone, a = t && i !== void 0 ? t.boneQ[i] : 0;
			if (t && a > 0) {
				let i = Lc(e, n, f);
				for (let n of t.ghosts) {
					if (n.of !== (a < .5 ? 1 : 2) || n.time < y.start || n.time >= y.end) continue;
					let o = mu(() => uu(Vl(e, l, n.time, new Map([[y.actor, n.pose]])))), s = mu(() => Su(S, n.time)), c = u(i, u(t.place, u(d(s), o)));
					O.push({
						kind: "markup",
						key: `prop-${l.id}-g${n.k}`,
						transform: r ? u(r, c) : c,
						opacity: m.opacity * n.opacity * t.amount * a,
						markup: l.markup
					});
				}
			}
		} else if (g > 0 && t - r >= -1e-9) {
			let i = Lc(e, n, f), a = Vl(e, l, t - r), o = p(i, [m.x, m.y]), s = p(i, [a.x, a.y]), c = 40 * Math.sqrt(Math.abs(T[0] * T[3] - T[1] * T[2])), d = Iu(g, o, [o[0] - s[0], o[1] - s[1]], c, Nu, .5 * c);
			d && (D = u(d.m, T));
		}
		if (l.def.cord) {
			let r = Lc(e, n, f), i = Gl(e, l.def.cord, uu(m), r, t, h);
			if (i) {
				let e = l.def.cord;
				o.push({
					z: e.z ?? (y ? (w ?? 0) - .001 : m.z - .001),
					order: s++,
					node: {
						kind: "path",
						key: `cord-${l.id}`,
						d: i,
						attrs: {
							fill: "none",
							stroke: e.color ?? "#2a2a2a",
							"stroke-width": Math.round((e.width ?? 3) * Math.hypot(r[0], r[1]) * 100) / 100,
							"stroke-linecap": "round",
							"stroke-linejoin": "round"
						}
					}
				});
			}
		}
		let k = y ? (w ?? 0) + (C.has(l.id) ? -.001 : .001) : m.z, A = b > 0 ? yl(`prop-${l.id}`, b, S ? hu(e, S, t) : t, e.fps, D) : void 0;
		A && (x += A.def);
		let j = [...O, {
			kind: "markup",
			key: `prop-${l.id}`,
			transform: D,
			opacity: m.opacity < 1 ? m.opacity : void 0,
			filter: a(f, T, E),
			...A ? { svgFilter: A.ref } : {},
			markup: m.side === "back" && l.def.back ? l.def.back : l.markup
		}];
		wl(l.composite, `prop-${l.id}`, j, Lc(e, n, f), T, c);
		for (let e of j) o.push({
			z: k,
			order: s++,
			node: e
		});
	}
	for (let r of e.fx) {
		let i = (t - r.start) / r.duration;
		if (i < 0 || i > 1 || r.type === "impactFrame" && r.variant && r.variant !== "flash") continue;
		let a, c = 100, l = 1, d;
		if (po.includes(r.type)) {
			if (a = [
				r.scale,
				0,
				0,
				r.scale,
				r.x,
				r.y
			], c = r.type === "caption" ? 1e6 : r.type === "impactFrame" ? 1000001 : 999, r.layer && r.layer !== "over") {
				let n = (r.actor ? e.actors.filter((e) => e.id === r.actor) : e.actors).map((e) => bu(e, t)).filter((e) => e.opacity > .01).map((e) => e.z);
				if (n.length && (c = Math.min(...n) - .02), r.layer === "replace") {
					let t = r.scale || 1;
					d = {
						color: r.type === "speedLines" ? r.color : r.fill ?? "#ffffff",
						box: [
							-r.x / t,
							-r.y / t,
							e.width / t,
							e.height / t
						]
					};
				}
			}
		} else if (r.actor) {
			let i = e.actors.find((e) => e.id === r.actor), o = h.get(i.id), s = r.anchor ?? _o[r.type] ?? (i.rig.anchors.head ? "head" : "origin"), d = (e) => {
				let t = i.rig.anchors[e];
				return p(u(o.world[t.bone], i.rig.bones[t.bone].setupWorldInv), t.at);
			}, f = [0, 0];
			if (s === "body" && !i.rig.anchors.body) {
				let e = i.rig.anchors.head ? d("head") : [0, 0];
				f = [e[0] * vo, e[1] * vo];
			} else s !== "origin" && (f = d(s));
			let m = u(Lc(e, n, i.def.parallax ?? 1), Su(i, t)), g = y.get(i.id), _ = p(m, [f[0] + r.offset[0], f[1] + r.offset[1]]), v = g ? p(g, _) : _, b = Math.hypot(m[0], m[1]) * r.scale, x = m[0] * m[3] - m[1] * m[2], S = xo.includes(r.type);
			a = [
				x < 0 && !S ? -b : b,
				0,
				0,
				b,
				v[0],
				v[1]
			], x < 0 && (l = -1), c = bu(i, t).z + (mo.includes(r.type) || za(r.type) && r.layer === "behind" ? -.01 : .5), r.type === "speech" && (c = 998);
		} else {
			let i = Lc(e, n, 1), o = r.prop ? e.props.find((e) => e.id === r.prop) : void 0, s = p(i, o ? (() => {
				let n = Vl(e, o, t, h);
				return [n.x + r.offset[0], n.y + r.offset[1]];
			})() : [r.x, r.y]), l = Math.hypot(i[0], i[1]) * r.scale;
			if (a = [
				l,
				0,
				0,
				l,
				s[0],
				s[1]
			], r.type === "speech" && (c = 998), za(r.type) && (o && (c = Vl(e, o, t, h).z + .01), r.layer === "behind")) {
				let n = e.actors.map((e) => bu(e, t)).filter((e) => e.opacity > .01).map((e) => e.z);
				c = Math.min(o ? c - .02 : 100, ...n) - .02;
			}
		}
		let f;
		if (r.to !== void 0) {
			let i = hl(e, n, r.to, t, h);
			f = [(i[0] - a[4]) / a[0], (i[1] - a[5]) / a[3]];
		}
		let m = Jt(Bo(r.type, i, t - r.start, {
			color: r.color,
			fill: r.fill,
			seed: r.seed,
			text: r.text,
			variant: r.variant,
			angle: r.angle,
			width: e.width,
			height: e.height,
			duration: r.duration,
			...r.type === "speech" ? { dir: l } : {},
			...d ? { backdrop: d } : {},
			...f ? { to: f } : {},
			...r.tilt === void 0 ? {} : { tilt: r.tilt }
		}));
		o.push({
			z: c,
			order: s++,
			node: {
				kind: "markup",
				key: `fx-${r.seed}-${r.start}`,
				transform: a,
				markup: m
			}
		});
	}
	for (let r of Eu(e, n, t, h, (n) => bu(e.actors.find((e) => e.id === n), t))) o.push({
		...r,
		order: s++
	});
	if (l) {
		let t = Jt(Zr(l, f, e.width, e.height));
		t && o.push({
			z: Infinity,
			order: s++,
			node: {
				kind: "markup",
				key: "lighting",
				markup: t
			}
		});
	}
	return e.transitions.forEach((r, i) => {
		let a = (t - r.start) / r.duration;
		if (a < 0 || a > 1) return;
		let c = Jt(ku({
			type: r.type,
			coverage: Ou(r.mode, a),
			uncovering: r.mode === "in" || r.mode === "outIn" && a > .5,
			color: r.color,
			direction: r.direction,
			center: gl(e, n, r.target, t, h),
			width: e.width,
			height: e.height,
			id: String(i)
		}));
		c && o.push({
			z: Infinity,
			order: s++ + 1e6,
			node: {
				kind: "markup",
				key: `transition-${i}`,
				markup: c
			}
		});
	}), o.sort((e, t) => e.z - t.z || e.order - t.order), o = Dl(Ol(e, t, o, c), e.width, e.height), {
		width: e.width,
		height: e.height,
		background: e.background,
		defs: e.defs + x + c.join(""),
		nodes: nl(o.map((e) => e.node))
	};
}
//#endregion
//#region ../../../../../../private/tmp/pencil-anime-dependencies/node_modules/zod/v4/core/util.js
function Wu(e) {
	let t = Object.values(e).filter((e) => typeof e == "number");
	return Object.entries(e).filter(([e, n]) => t.indexOf(+e) === -1).map(([e, t]) => t);
}
function Gu(e, t = "|") {
	return e.map((e) => gd(e)).join(t);
}
function Ku(e, t) {
	return typeof t == "bigint" ? t.toString() : t;
}
var qu = class {
	constructor(e) {
		this._getter = e, this._value = void 0;
	}
	get value() {
		let e = this._getter;
		return e !== void 0 && (this._value = e(), this._getter = void 0), this._value;
	}
};
function Ju(e) {
	return new qu(e);
}
function Yu(e) {
	return e == null;
}
function Xu(e) {
	let t = +!!e.startsWith("^"), n = e.endsWith("$") ? e.length - 1 : e.length;
	return e.slice(t, n);
}
function Zu(e, t) {
	let n = e / t, r = Math.round(n), i = 4 * 2 ** -52 * Math.max(Math.abs(n), 1);
	return Math.abs(n - r) < i ? 0 : n - r;
}
function Qu(e, t, n) {
	Object.defineProperty(e, t, {
		value: n,
		writable: !0,
		enumerable: !0,
		configurable: !0
	});
}
function $u(e) {
	let t = Object.getOwnPropertyDescriptor(e, "shape");
	return t?.get ? t.get.raw : t?.value;
}
function ed(e) {
	return $u(e._zod.def) ?? e._zod.def.shape;
}
function td(e, t, n) {
	Object.defineProperty(e, t, {
		get() {
			let e = n();
			return Qu(this, t, e), e;
		},
		enumerable: !0,
		configurable: !0
	});
}
function nd(e, t, n) {
	t in e ? Qu(e, t, n) : e[t] = n;
}
function rd(e, t, n, r) {
	let i = ed(t);
	for (let a of n) {
		let n = Object.getOwnPropertyDescriptor(i, a);
		n.enumerable && (n.get ? td(e, a, () => {
			let e = t._zod.def.shape[a];
			return r ? r(e, a) : e;
		}) : nd(e, a, r ? r(n.value, a) : n.value));
	}
}
function id(e, t) {
	for (let n of Reflect.ownKeys(t)) {
		let r = Object.getOwnPropertyDescriptor(t, n);
		r.enumerable && (r.get ? td(e, n, () => t[n]) : nd(e, n, r.value));
	}
}
function ad(...e) {
	let t = {};
	for (let n of e) Object.assign(t, Object.getOwnPropertyDescriptors(n));
	return Object.defineProperties({}, t);
}
function od(e) {
	return JSON.stringify(e);
}
function sd(e) {
	return e.toLowerCase().trim().replace(/[^\w\s-]/g, "").replace(/[\s_-]+/g, "-").replace(/^-+|-+$/g, "");
}
var cd = "captureStackTrace" in Error ? Error.captureStackTrace : (...e) => {};
function ld(e) {
	return typeof e == "object" && !!e && !Array.isArray(e);
}
var ud = /* @__PURE__*/ Ju(() => {
	if (sf.jitless || typeof navigator < "u" && navigator?.userAgent?.includes("Cloudflare")) return !1;
	try {
		return Function(""), !0;
	} catch {
		return !1;
	}
});
function dd(e) {
	if (ld(e) === !1) return !1;
	let t = e.constructor;
	if (t === void 0 || typeof t != "function") return !0;
	let n = t.prototype;
	return !(ld(n) === !1 || Object.prototype.hasOwnProperty.call(n, "isPrototypeOf") === !1);
}
function fd(e) {
	return dd(e) ? { ...e } : Array.isArray(e) ? [...e] : e instanceof Map ? new Map(e) : e instanceof Set ? new Set(e) : e;
}
var pd = /* @__PURE__*/ new Set([
	"string",
	"number",
	"symbol"
]);
function md(e) {
	return e.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function hd(e, t, n) {
	let r = new e._zod.constr(t ?? e._zod.def);
	return (!t || n?.parent) && (r._zod.parent = e), r;
}
function W(e) {
	let t = e;
	if (!t) return {};
	if (typeof t == "string") return { error: () => t };
	if (t?.message !== void 0) {
		if (t?.error !== void 0) throw Error("Cannot specify both `message` and `error` params");
		t.error = t.message;
	}
	return delete t.message, typeof t.error == "string" ? {
		...t,
		error: () => t.error
	} : t;
}
function gd(e) {
	return typeof e == "bigint" ? e.toString() + "n" : typeof e == "string" ? `"${e}"` : `${e}`;
}
function _d(e) {
	return Object.keys(e).filter((t) => e[t]._zod.optin !== void 0 && e[t]._zod.optout === "optional");
}
var vd = {
	safeint: [-(2 ** 53 - 1), 2 ** 53 - 1],
	int32: [-2147483648, 2147483647],
	uint32: [0, 4294967295],
	float32: [-34028234663852886e22, 34028234663852886e22],
	float64: [-Number.MAX_VALUE, Number.MAX_VALUE]
}, yd = {
	int64: [/* @__PURE__*/ BigInt("-9223372036854775808"), /* @__PURE__*/ BigInt("9223372036854775807")],
	uint64: [/* @__PURE__*/ BigInt(0), /* @__PURE__*/ BigInt("18446744073709551615")]
};
function bd(e, t) {
	let n = e._zod.def, r = n.checks;
	if (r && r.length > 0) throw Error(".pick() cannot be used on object schemas containing refinements");
	let i = {};
	return rd(i, e, xd(e, t)), hd(e, ad(n, {
		shape: i,
		checks: []
	}));
}
function xd(e, t) {
	let n = ed(e), r = [];
	for (let e of Reflect.ownKeys(t)) {
		if (!Object.getOwnPropertyDescriptor(n, e)?.enumerable) throw Error(`Unrecognized key: "${String(e)}"`);
		t[e] && r.push(e);
	}
	return r;
}
function Sd(e, t) {
	let n = e._zod.def, r = n.checks;
	if (r && r.length > 0) throw Error(".omit() cannot be used on object schemas containing refinements");
	let i = new Set(xd(e, t)), a = {};
	return rd(a, e, Reflect.ownKeys(ed(e)).filter((e) => !i.has(e))), hd(e, ad(n, {
		shape: a,
		checks: []
	}));
}
function Cd(e, t) {
	if (!dd(t)) throw Error("Invalid input to extend: expected a plain object");
	let n = e._zod.def.checks;
	if (n && n.length > 0) {
		let n = ed(e);
		for (let e of Reflect.ownKeys(t)) if (Object.getOwnPropertyDescriptor(n, e) !== void 0) throw Error("Cannot overwrite keys on object schemas containing refinements. Use `.safeExtend()` instead.");
	}
	return hd(e, ad(e._zod.def, { shape: wd(e, t) }));
}
function wd(e, t) {
	let n = {};
	return rd(n, e, Reflect.ownKeys(ed(e))), id(n, t), n;
}
function Td(e, t) {
	if (!dd(t)) throw Error("Invalid input to safeExtend: expected a plain object");
	return hd(e, ad(e._zod.def, { shape: wd(e, t) }));
}
function Ed(e, t) {
	if (!t?._zod?.def) throw Error("Invalid input to merge: expected an object schema. To merge a plain shape, use `.extend()`.");
	if (e._zod.def.checks?.length) throw Error(".merge() cannot be used on object schemas containing refinements. Use .safeExtend() instead.");
	let n = {};
	return rd(n, e, Reflect.ownKeys(ed(e))), rd(n, t, Reflect.ownKeys(ed(t))), hd(e, ad(e._zod.def, {
		shape: n,
		get catchall() {
			return t._zod.def.catchall;
		},
		checks: t._zod.def.checks ?? []
	}));
}
function Dd(e, t, n, r = "partial") {
	let i = t._zod.def.checks;
	if (i && i.length > 0) throw Error(`.${r}() cannot be used on object schemas containing refinements`);
	let a = n ? new Set(xd(t, n)) : void 0, o = {};
	return rd(o, t, Reflect.ownKeys(ed(t)), e && ((t, n) => a && !a.has(n) ? t : new e({
		type: "optional",
		innerType: t
	}))), hd(t, ad(t._zod.def, {
		shape: o,
		checks: []
	}));
}
function Od(e, t, n) {
	let r = n ? new Set(xd(t, n)) : void 0, i = {};
	return rd(i, t, Reflect.ownKeys(ed(t)), (t, n) => r && !r.has(n) ? t : new e({
		type: "nonoptional",
		innerType: t
	})), hd(t, ad(t._zod.def, { shape: i }));
}
function kd(e, t = 0) {
	if (e.aborted === !0) return !0;
	for (let n = t; n < e.issues.length; n++) if (e.issues[n]?.continue !== !0) return !0;
	return !1;
}
function Ad(e, t = 0) {
	if (e.aborted === !0) return !0;
	for (let n = t; n < e.issues.length; n++) if (e.issues[n]?.continue === !1) return !0;
	return !1;
}
function jd(e, t) {
	return t.map((t) => {
		var n;
		return (n = t).path ?? (n.path = []), t.path.unshift(e), t;
	});
}
function Md(e) {
	return typeof e == "string" ? e : e?.message;
}
function Nd(e) {
	let t = [];
	for (let n of e ?? []) {
		let e = n._zod.def;
		if (!/_(length|size)$|_equals$/.test(e.check)) break;
		let r = e.maximum ?? e.length ?? e.size;
		r >= 0 && t.push([r, n]);
	}
	return t;
}
function Pd(e, t, n) {
	var r;
	for (let i = t; i < e.length; i++) (r = e[i]).schema ?? (r.schema = n);
}
function Fd(e, t, n) {
	var r;
	let i = e.inst?._zod?.traits;
	i?.has("$ZodType") && (i.has("$ZodCheck") ? (r = e).schema ?? (r.schema = e.inst) : e.schema = e.inst);
	let a = e.schema === e.inst ? void 0 : e.schema?._zod.def?.error, o = e.message ? e.message : Md(e.inst?._zod.def?.error?.(e)) ?? Md(a?.(e)) ?? Md(t?.error?.(e)) ?? Md(n.customError?.(e)) ?? Md(n.localeError?.(e)) ?? "Invalid input", s = {};
	for (let t of Object.keys(e)) t === "inst" || t === "schema" || t === "continue" || t === "input" || t === "__proto__" || (s[t] = e[t]);
	return s.path ??= [], s.message = o, t?.reportInput && (s.input = e.input), s;
}
var Id = /[\uD800-\uDBFF]/;
function Ld(e) {
	let t = e.length;
	if (!Id.test(e)) return t;
	let n = t;
	for (let r = 0; r < t - 1; r++) (e.charCodeAt(r) & 64512) == 55296 && (e.charCodeAt(r + 1) & 64512) == 56320 && (n--, r++);
	return n;
}
function Rd(e) {
	return Array.isArray(e) ? "array" : typeof e == "string" ? "string" : "unknown";
}
function zd(e) {
	let t = typeof e;
	switch (t) {
		case "number": return Number.isNaN(e) ? "nan" : "number";
		case "object": {
			if (e === null) return "null";
			if (Array.isArray(e)) return "array";
			let t = e;
			if (t && Object.getPrototypeOf(t) !== Object.prototype && "constructor" in t && t.constructor) return t.constructor.name;
		}
	}
	return t;
}
function Bd(...e) {
	let [t, n, r] = e;
	return typeof t == "string" ? {
		message: t,
		code: "custom",
		input: n,
		inst: r
	} : { ...t };
}
function Vd(e, t) {
	for (let n in t) {
		let r = Object.getOwnPropertyDescriptor(t, n);
		r.get ? Object.defineProperty(e, n, {
			...r,
			enumerable: !1
		}) : Gd(e, n, r.value);
	}
}
function Hd(e, t, n, r = !0) {
	return Object.defineProperty(e, t, {
		configurable: !0,
		writable: !0,
		enumerable: r,
		value: n
	}), n;
}
function Ud(e, t, n) {
	return Hd(e, t, n, !1);
}
function Wd(e, t) {
	for (let n in e) {
		let r = e[n];
		Object.defineProperty(t, n, {
			configurable: !0,
			enumerable: !0,
			get() {
				return Hd(this, n, r(this));
			},
			set(e) {
				Hd(this, n, e);
			}
		});
	}
	return t;
}
function Gd(e, t, n) {
	Object.defineProperty(e, t, {
		configurable: !0,
		get() {
			return this == null ? n : Hd(this, t, n.bind(this));
		},
		set(e) {
			Hd(this, t, e);
		}
	});
}
function Kd(e, t) {
	let n = Object.getPrototypeOf(e);
	return t in n ? void 0 : n;
}
var qd, Jd = !1, Yd = {
	configurable: !0,
	get() {
		Jd = !0;
	}
};
function Xd(e, t, n) {
	let r = Object.getPrototypeOf(e._zod);
	if (t in r && qd !== e._zod) {
		qd = void 0;
		return;
	}
	qd = e._zod, Object.defineProperty(r, t, {
		configurable: !0,
		get() {
			Object.defineProperty(this, t, Yd);
			let e = Jd;
			Jd = !1;
			try {
				let r = n(this);
				return Jd ? delete this[t] : Object.defineProperty(this, t, {
					configurable: !0,
					writable: !0,
					value: r
				}), Jd ||= e, r;
			} catch (n) {
				throw delete this[t], Jd ||= e, n;
			}
		},
		set(e) {
			Object.defineProperty(this, t, {
				configurable: !0,
				writable: !0,
				value: e
			});
		}
	});
}
function Zd(e, t, n, r) {
	let i = Kd(e, t);
	i && Object.defineProperty(i, t, {
		configurable: !0,
		get() {
			let e = {
				configurable: !0,
				writable: !0,
				enumerable: r,
				value: void 0
			};
			return Object.defineProperty(this, t, e), e.value = n(this), Object.defineProperty(this, t, e), e.value;
		},
		set(e) {
			Object.defineProperty(this, t, {
				configurable: !0,
				writable: !0,
				enumerable: r,
				value: e
			});
		}
	});
}
var Qd = "~constantCatch";
function $d(e) {
	let t = () => e;
	return t[Qd] = !0, t;
}
//#endregion
//#region ../../../../../../private/tmp/pencil-anime-dependencies/node_modules/zod/v4/core/core.js
var ef, tf = {
	value: void 0,
	enumerable: !1
}, nf = "captureStackTrace" in Error ? Error : null;
function rf(e) {
	let t = nf;
	if (t) {
		let n = t.stackTraceLimit;
		if (typeof n == "number") {
			try {
				t.stackTraceLimit = 0;
			} catch {
				return nf = null, new e();
			}
			try {
				return new e();
			} finally {
				t.stackTraceLimit = n;
			}
		}
	}
	return new e();
}
function G(e, t, n, r) {
	let i = {};
	function a(e) {
		this.def = e, this.constr = d, this.traits = /* @__PURE__ */ new Set();
	}
	a.prototype = i;
	let o = n, s = o && /* @__PURE__ */ new WeakSet();
	function c(n, r) {
		if (!n._zod) {
			tf.value = new a(r);
			try {
				Object.defineProperty(n, "_zod", tf);
			} finally {
				tf.value = void 0;
			}
		} else if (n._zod.traits.has(e)) return;
		if (n._zod.traits.add(e), t(n, r), s) {
			let e = Object.getPrototypeOf(n), t = n._zod.constr.prototype, r = e;
			for (; r && r !== t;) r = Object.getPrototypeOf(r);
			let i = r ?? e;
			s.has(i) || (s.add(i), Vd(i, o));
		}
		let i = d.prototype;
		for (let e in i) Object.prototype.hasOwnProperty.call(i, e) && (e in n || (n[e] = i[e].bind(n)));
	}
	let l = r?.Parent ?? Object;
	class u extends l {}
	Object.defineProperty(u, "name", { value: e });
	function d(e) {
		let t = r?.Parent ? rf(u) : this;
		c(t, e);
		let n = t._zod.deferred;
		if (n) {
			for (let e of n) e();
			t._zod.deferred = void 0;
		}
		let i = globalThis.__zod_globalConfig?.postProcessor;
		return i && i(t), t;
	}
	return Object.defineProperty(d, "init", { value: c }), Object.defineProperty(d, Symbol.hasInstance, { value: (t) => r?.Parent && t instanceof r.Parent ? !0 : t?._zod?.traits?.has(e) }), Object.defineProperty(d, "name", { value: e }), d;
}
var af = class extends Error {
	constructor() {
		super("Encountered Promise during synchronous parse. Use .parseAsync() instead.");
	}
}, of = class extends Error {
	constructor(e) {
		super(`Encountered unidirectional transform during encode: ${e}`), this.name = "ZodEncodeError";
	}
};
(ef = globalThis).__zod_globalConfig ?? (ef.__zod_globalConfig = {});
var sf = globalThis.__zod_globalConfig;
function cf(e) {
	return e && Object.assign(sf, e), sf;
}
//#endregion
//#region ../../../../../../private/tmp/pencil-anime-dependencies/node_modules/zod/v4/core/errors.js
function lf() {
	let e = this._zod;
	return e.message ??= JSON.stringify(e.def, Ku, 2), e.message;
}
function uf(e) {
	this._zod.message = e;
}
var df = {
	get: lf,
	set: uf,
	enumerable: !0,
	configurable: !0
}, ff = {
	value: void 0,
	enumerable: !1
}, pf = /* @__PURE__ */ new WeakSet([Object.prototype, Error.prototype]), mf = (e, t) => {
	e.name = "$ZodError", ff.value = t, Object.defineProperty(e, "issues", ff), ff.value = void 0, Object.defineProperty(e, "message", df);
	let n = Object.getPrototypeOf(e);
	pf.has(n) || (pf.add(n), Object.defineProperty(n, "toString", {
		configurable: !0,
		enumerable: !1,
		get() {
			let e = () => this.message;
			return Object.defineProperty(this, "toString", {
				value: e,
				configurable: !0,
				writable: !0
			}), e;
		},
		set(e) {
			Object.defineProperty(this, "toString", {
				value: e,
				configurable: !0,
				writable: !0
			});
		}
	}));
}, hf = G("$ZodError", mf);
G("$ZodError", mf, void 0, { Parent: Error });
function gf(e, t, n) {
	return Object.prototype.hasOwnProperty.call(e, t) || (t === "__proto__" ? Object.defineProperty(e, t, {
		value: n(),
		writable: !0,
		enumerable: !0,
		configurable: !0
	}) : e[t] = n()), e[t];
}
function _f(e, t = (e) => e.message) {
	let n = {}, r = [];
	for (let i of e.issues) i.path.length > 0 ? gf(n, i.path[0], () => []).push(t(i)) : r.push(t(i));
	return {
		formErrors: r,
		fieldErrors: n
	};
}
function vf(e, t = (e) => e.message) {
	let n = { _errors: [] }, r = (e, i = []) => {
		for (let a of e.issues) if (a.code === "invalid_union" && a.errors.length) a.errors.map((e) => r({ issues: e }, [...i, ...a.path]));
		else if (a.code === "invalid_key") r({ issues: a.issues }, [...i, ...a.path]);
		else if (a.code === "invalid_element") r({ issues: a.issues }, [...i, ...a.path]);
		else {
			let e = [...i, ...a.path];
			if (e.length === 0) n._errors.push(t(a));
			else {
				let r = n, i = 0;
				for (; i < e.length;) {
					let n = e[i], o = i === e.length - 1;
					if (n === "_errors") {
						o && r._errors.push(t(a)), i++;
						continue;
					}
					Object.prototype.hasOwnProperty.call(r, n) || Object.defineProperty(r, n, {
						value: { _errors: [] },
						enumerable: !0,
						writable: !0,
						configurable: !0
					});
					let s = r[n];
					o && s._errors.push(t(a)), r = s, i++;
				}
			}
		}
	};
	return r(e), n;
}
//#endregion
//#region ../../../../../../private/tmp/pencil-anime-dependencies/node_modules/zod/v4/core/parse.js
function yf(e, t) {
	return {
		callee: t?.callee ?? e,
		Err: t?.Err
	};
}
var bf = (e) => {
	let t = (n, r, i, a) => {
		let o = i ? {
			...i,
			async: !1
		} : { async: !1 }, s = n._zod.run({
			value: r,
			issues: []
		}, o);
		if (s instanceof Promise) throw new af();
		if (s.issues.length) {
			let n = new (a?.Err ?? e)(s.issues.map((e) => Fd(e, o, cf())));
			throw cd(n, a?.callee ?? t), n;
		}
		return s.value;
	};
	return t;
}, xf = (e) => {
	let t = async (n, r, i, a) => {
		let o = i ? {
			...i,
			async: !0
		} : { async: !0 }, s = n._zod.run({
			value: r,
			issues: []
		}, o);
		if (s instanceof Promise && (s = await s), s.issues.length) {
			let n = new (a?.Err ?? e)(s.issues.map((e) => Fd(e, o, cf())));
			throw cd(n, a?.callee ?? t), n;
		}
		return s.value;
	};
	return t;
}, Sf = (e) => (t, n, r) => {
	let i = r ? {
		...r,
		async: !1
	} : { async: !1 }, a = t._zod.run({
		value: n,
		issues: []
	}, i);
	if (a instanceof Promise) throw new af();
	return a.issues.length ? Cf(e, a.issues, i) : {
		success: !0,
		data: a.value
	};
};
function Cf(e, t, n) {
	let r;
	return {
		success: !1,
		get error() {
			return r || (r = new e(t.map((e) => Fd(e, n, cf()))), t = void 0, n = void 0), r;
		},
		set error(e) {
			r = e, t = void 0, n = void 0;
		}
	};
}
var wf = (e) => async (t, n, r) => {
	let i = r ? {
		...r,
		async: !0
	} : { async: !0 }, a = t._zod.run({
		value: n,
		issues: []
	}, i);
	return a instanceof Promise && (a = await a), a.issues.length ? Cf(e, a.issues, i) : {
		success: !0,
		data: a.value
	};
}, Tf = /* @__PURE__ */ Symbol.for("zod.compile.invalid"), Ef = /* @__PURE__ */ Symbol.for("zod.compile.fallback"), Df = ((e, t, n) => {
	let r = e._zod.bag.validator;
	if (r !== void 0) {
		if (r(t) !== Tf) return !0;
		if (r.definite === !0 && n === void 0) return !1;
	}
	return Of(e, t, n);
});
function Of(e, t, n) {
	let r = n ? {
		...n,
		async: !1,
		abortEarly: !0
	} : {
		async: !1,
		abortEarly: !0
	}, i = e._zod.bag.fallbackRun, a;
	if (i ? (r[Ef] = !0, a = i({
		value: t,
		issues: []
	}, r)) : a = e._zod.run({
		value: t,
		issues: []
	}, r), a instanceof Promise) throw new af();
	return a.issues.length === 0;
}
var kf = async (e, t, n) => {
	let r = n ? {
		...n,
		async: !0,
		abortEarly: !0
	} : {
		async: !0,
		abortEarly: !0
	}, i = e._zod.run({
		value: t,
		issues: []
	}, r);
	return i instanceof Promise && (i = await i), i.issues.length === 0;
}, Af = (e) => {
	let t = bf(e), n = (e, r, i, a) => t(e, r, i ? {
		...i,
		direction: "backward"
	} : { direction: "backward" }, yf(n, a));
	return n;
}, jf = (e) => {
	let t = bf(e), n = (e, r, i, a) => t(e, r, i, yf(n, a));
	return n;
}, Mf = (e) => {
	let t = xf(e), n = async (e, r, i, a) => await t(e, r, i ? {
		...i,
		direction: "backward"
	} : { direction: "backward" }, yf(n, a));
	return n;
}, Nf = (e) => {
	let t = xf(e), n = async (e, r, i, a) => await t(e, r, i, yf(n, a));
	return n;
}, Pf = (e) => (t, n, r) => {
	let i = r ? {
		...r,
		direction: "backward"
	} : { direction: "backward" };
	return Sf(e)(t, n, i);
}, Ff = (e) => (t, n, r) => Sf(e)(t, n, r), If = (e) => async (t, n, r) => {
	let i = r ? {
		...r,
		direction: "backward"
	} : { direction: "backward" };
	return wf(e)(t, n, i);
}, Lf = (e) => async (t, n, r) => wf(e)(t, n, r), Rf = /^[cC][0-9a-z]{6,}$/, zf = /^[0-9a-z]+$/, Bf = /^[0-7][0-9A-HJKMNP-TV-Za-hjkmnp-tv-z]{25}$/, Vf = /^[0-9a-vA-V]{20}$/, Hf = /^[A-Za-z0-9]{27}$/, Uf = /^[a-zA-Z0-9_-]{21}$/;
function Wf(e) {
	return RegExp(`^[a-zA-Z0-9_-]{${e}}$`);
}
var Gf = /^P(?:(\d+W)|(?!.*W)(?=\d|T\d)(\d+Y)?(\d+M)?(\d+D)?(T(?=\d)(\d+H)?(\d+M)?(\d+([.,]\d+)?S)?)?)$/, Kf = /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})$/, qf = (e) => e ? RegExp(`^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-${e}[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12})$`) : /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$/, Jf = /^(?:[A-Za-z0-9_'+\-]+\.)*[A-Za-z0-9_'+\-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9\-]*\.)+[A-Za-z]{2,}$/, Yf = "^(?=[\\s\\S]*[\\p{Extended_Pictographic}\\p{Regional_Indicator}\\u20E3])[\\p{Extended_Pictographic}\\p{Emoji_Component}]+$";
function Xf() {
	return new RegExp(Yf, "u");
}
var Zf = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])$/, Qf = /^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:))$/, $f = /^((25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\/([0-9]|[1-2][0-9]|3[0-2])$/, ep = /^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:))\/(12[0-8]|1[01][0-9]|[1-9]?[0-9])$/, tp = /^$|^(?:[0-9a-zA-Z+/]{4})*(?:(?:[0-9a-zA-Z+/]{2}==)|(?:[0-9a-zA-Z+/]{3}=))?$/, np = /^(?:[A-Za-z0-9_-]{4})*(?:[A-Za-z0-9_-]{2,3})?$/, rp = /^https?$/, ip = /^\+[1-9]\d{6,14}$/, ap = "(?:(?:\\d\\d[2468][048]|\\d\\d[13579][26]|\\d\\d0[48]|[02468][048]00|[13579][26]00)-02-29|\\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\\d|30)|(?:02)-(?:0[1-9]|1\\d|2[0-8])))";
function op(e) {
	return RegExp(`^${e}$`);
}
var sp = /*@__PURE__*/ op(ap);
function cp(e) {
	let t = "(?:[01]\\d|2[0-3]):[0-5]\\d";
	return typeof e.precision == "number" ? e.precision === -1 ? `${t}` : e.precision === 0 ? `${t}:[0-5]\\d` : `${t}:[0-5]\\d\\.\\d{${e.precision}}` : e.seconds ? `${t}:[0-5]\\d(?:\\.\\d+)?` : `${t}(?::[0-5]\\d(?:\\.\\d+)?)?`;
}
function lp(e) {
	return RegExp(`^${cp(e)}$`);
}
function up(e) {
	let t = ["Z"];
	e.offset && t.push("([+-](?:[01]\\d|2[0-3]):[0-5]\\d)");
	let n = `${cp({
		precision: e.precision,
		seconds: !0
	})}(?:${t.join("|")})`, r = e.local ? `${n}|${cp({ precision: e.precision })}` : n;
	return RegExp(`^${ap}T(?:${r})$`);
}
var dp = /^[\s\S]{0,}$/, fp = /^-?\d+$/, pp = /^-?\d+(?:\.\d+)?$/, mp = /^(?:true|false)$/i, hp = /^null$/i, gp = /^[^A-Z]*$/, _p = /^[^a-z]*$/, vp = /*@__PURE__*/ G("$ZodCheck", (e, t) => {
	var n;
	e._zod ??= {}, e._zod.def = t, (n = e._zod).onattach ?? (n.onattach = []);
}), yp = (e) => {
	let t = e.value;
	return !Yu(t) && t.length !== void 0;
}, bp = {
	number: "number",
	bigint: "bigint",
	object: "date"
}, xp = /*@__PURE__*/ G("$ZodCheckLessThan", (e, t) => {
	vp.init(e, t);
	let n = bp[typeof t.value];
	e._zod.check = (r) => {
		(t.inclusive ? r.value <= t.value : r.value < t.value) || r.issues.push({
			origin: bp[typeof r.value] ?? n,
			code: "too_big",
			maximum: typeof t.value == "object" ? t.value.getTime() : t.value,
			input: r.value,
			inclusive: t.inclusive,
			inst: e,
			continue: !t.abort
		});
	};
}), Sp = /*@__PURE__*/ G("$ZodCheckGreaterThan", (e, t) => {
	vp.init(e, t);
	let n = bp[typeof t.value];
	e._zod.check = (r) => {
		(t.inclusive ? r.value >= t.value : r.value > t.value) || r.issues.push({
			origin: bp[typeof r.value] ?? n,
			code: "too_small",
			minimum: typeof t.value == "object" ? t.value.getTime() : t.value,
			input: r.value,
			inclusive: t.inclusive,
			inst: e,
			continue: !t.abort
		});
	};
}), Cp = /*@__PURE__*/ G("$ZodCheckMultipleOf", (e, t) => {
	vp.init(e, t), e._zod.check = (n) => {
		if (typeof n.value != typeof t.value) throw Error("Cannot mix number and bigint in multiple_of check.");
		(typeof n.value == "bigint" ? t.value !== BigInt(0) && n.value % t.value === BigInt(0) : Zu(n.value, t.value) === 0) || n.issues.push({
			origin: typeof n.value,
			code: "not_multiple_of",
			divisor: t.value,
			input: n.value,
			inst: e,
			continue: !t.abort
		});
	};
}), wp = /*@__PURE__*/ G("$ZodCheckNumberFormat", (e, t) => {
	vp.init(e, t), t.format = t.format || "float64";
	let n = t.format?.includes("int"), r = n ? "int" : "number", [i, a] = vd[t.format];
	e._zod.check = (o) => {
		let s = o.value;
		if (n) {
			if (!Number.isInteger(s)) {
				o.issues.push({
					expected: r,
					format: t.format,
					code: "invalid_type",
					continue: !1,
					input: s,
					inst: e
				});
				return;
			}
			if (!Number.isSafeInteger(s)) {
				s > 0 ? o.issues.push({
					input: s,
					code: "too_big",
					maximum: 2 ** 53 - 1,
					note: "Integers must be within the safe integer range.",
					inst: e,
					origin: r,
					inclusive: !0,
					continue: !t.abort
				}) : o.issues.push({
					input: s,
					code: "too_small",
					minimum: -(2 ** 53 - 1),
					note: "Integers must be within the safe integer range.",
					inst: e,
					origin: r,
					inclusive: !0,
					continue: !t.abort
				});
				return;
			}
		}
		s < i && o.issues.push({
			origin: "number",
			input: s,
			code: "too_small",
			minimum: i,
			inclusive: !0,
			inst: e,
			continue: !t.abort
		}), s > a && o.issues.push({
			origin: "number",
			input: s,
			code: "too_big",
			maximum: a,
			inclusive: !0,
			inst: e,
			continue: !t.abort
		});
	};
}), Tp = /*@__PURE__*/ G("$ZodCheckMaxLength", (e, t) => {
	var n;
	vp.init(e, t), (n = e._zod.def).when ?? (n.when = yp), e._zod.check = (n) => {
		let r = n.value, i = r.length;
		if ((typeof r == "string" && i > t.maximum ? Ld(r) : i) <= t.maximum) return;
		let a = Rd(r);
		n.issues.push({
			origin: a,
			code: "too_big",
			maximum: t.maximum,
			inclusive: !0,
			input: r,
			inst: e,
			continue: !t.abort
		});
	};
}), Ep = /*@__PURE__*/ G("$ZodCheckMinLength", (e, t) => {
	var n;
	vp.init(e, t), (n = e._zod.def).when ?? (n.when = yp), e._zod.check = (n) => {
		let r = n.value, i = r.length;
		if ((typeof r == "string" && i >= t.minimum && i < t.minimum * 2 ? Ld(r) : i) >= t.minimum) return;
		let a = Rd(r);
		n.issues.push({
			origin: a,
			code: "too_small",
			minimum: t.minimum,
			inclusive: !0,
			input: r,
			inst: e,
			continue: !t.abort
		});
	};
}), Dp = /*@__PURE__*/ G("$ZodCheckLengthEquals", (e, t) => {
	var n;
	vp.init(e, t), (n = e._zod.def).when ?? (n.when = yp), e._zod.check = (n) => {
		let r = n.value, i = r.length, a = typeof r == "string" && i >= t.length && i <= t.length * 2 ? Ld(r) : i;
		if (a === t.length) return;
		let o = Rd(r), s = a > t.length;
		n.issues.push({
			origin: o,
			...s ? {
				code: "too_big",
				maximum: t.length
			} : {
				code: "too_small",
				minimum: t.length
			},
			inclusive: !0,
			exact: !0,
			input: n.value,
			inst: e,
			continue: !t.abort
		});
	};
}), Op = /*@__PURE__*/ G("$ZodCheckStringFormat", (e, t) => {
	var n, r;
	vp.init(e, t), t.pattern ? (n = e._zod).check ?? (n.check = (n) => {
		t.pattern.lastIndex = 0, !t.pattern.test(n.value) && n.issues.push({
			origin: "string",
			code: "invalid_format",
			format: t.format,
			input: n.value,
			...t.pattern ? { pattern: t.pattern.toString() } : {},
			inst: e,
			continue: !t.abort
		});
	}) : (r = e._zod).check ?? (r.check = () => {});
}), kp = /*@__PURE__*/ G("$ZodCheckRegex", (e, t) => {
	Op.init(e, t), e._zod.check = (n) => {
		t.pattern.lastIndex = 0, !t.pattern.test(n.value) && n.issues.push({
			origin: "string",
			code: "invalid_format",
			format: "regex",
			input: n.value,
			pattern: t.pattern.toString(),
			inst: e,
			continue: !t.abort
		});
	};
}), Ap = /*@__PURE__*/ G("$ZodCheckLowerCase", (e, t) => {
	t.pattern ??= gp, Op.init(e, t);
}), jp = /*@__PURE__*/ G("$ZodCheckUpperCase", (e, t) => {
	t.pattern ??= _p, Op.init(e, t);
}), Mp = /*@__PURE__*/ G("$ZodCheckIncludes", (e, t) => {
	vp.init(e, t);
	let n = md(t.includes);
	t.pattern = new RegExp(typeof t.position == "number" ? `^.{${t.position},}${n}` : n), e._zod.check = (n) => {
		n.value.includes(t.includes, t.position) || n.issues.push({
			origin: "string",
			code: "invalid_format",
			format: "includes",
			includes: t.includes,
			input: n.value,
			inst: e,
			continue: !t.abort
		});
	};
}), Np = /*@__PURE__*/ G("$ZodCheckStartsWith", (e, t) => {
	vp.init(e, t);
	let n = RegExp(`^${md(t.prefix)}.*`);
	t.pattern ??= n, e._zod.check = (n) => {
		n.value.startsWith(t.prefix) || n.issues.push({
			origin: "string",
			code: "invalid_format",
			format: "starts_with",
			prefix: t.prefix,
			input: n.value,
			inst: e,
			continue: !t.abort
		});
	};
}), Pp = /*@__PURE__*/ G("$ZodCheckEndsWith", (e, t) => {
	vp.init(e, t);
	let n = RegExp(`.*${md(t.suffix)}$`);
	t.pattern ??= n, e._zod.check = (n) => {
		n.value.endsWith(t.suffix) || n.issues.push({
			origin: "string",
			code: "invalid_format",
			format: "ends_with",
			suffix: t.suffix,
			input: n.value,
			inst: e,
			continue: !t.abort
		});
	};
}), Fp = /*@__PURE__*/ G("$ZodCheckOverwrite", (e, t) => {
	vp.init(e, t), e._zod.check = (e) => {
		e.value = t.tx(e.value);
	};
}), Ip = class {
	constructor(e = [], t = {}) {
		this.content = [], this.indent = 0, this.args = e, this.closed = t;
	}
	indented(e) {
		this.indent += 1;
		try {
			e(this);
		} finally {
			--this.indent;
		}
	}
	write(e) {
		if (typeof e == "function") {
			e(this, { execution: "sync" }), e(this, { execution: "async" });
			return;
		}
		let t = e.split("\n").filter((e) => e), n = Math.min(...t.map((e) => e.length - e.trimStart().length)), r = t.map((e) => e.slice(n)).map((e) => " ".repeat(this.indent * 2) + e);
		for (let e of r) this.content.push(e);
	}
	compile() {
		let e = Function, t = this?.content ?? [""];
		return new e(...Object.keys(this.closed), `return function (${this.args.join(", ")}) {\n${t.join("\n")}\n};`)(...Object.values(this.closed));
	}
}, Lp = {
	major: 4,
	minor: 6,
	patch: 7
}, Rp = /*@__PURE__*/ G("$ZodType", (e, t) => {
	var n;
	e ??= {}, e._zod.def = t, e._zod.bag = e._zod.bag || {}, e._zod.version = Lp;
	let r = e._zod.def.checks, i = e._zod.traits.has("$ZodCheck") ? [e, ...r ?? []] : r?.length ? [...r] : [];
	for (let t of i) for (let n of t._zod.onattach) n(e);
	if (i.length === 0) (n = e._zod).deferred ?? (n.deferred = []), e._zod.deferred?.push(() => {
		e._zod.run = e._zod.parse;
	});
	else {
		let t = (t, n, r) => {
			if (t.memo) return t;
			let i = kd(t), a;
			for (let o of n) {
				if (o._zod.def.when) {
					if (Ad(t) || !o._zod.def.when(t)) continue;
				} else if (i) continue;
				let n = t.issues.length, s = o._zod.check(t);
				if (s instanceof Promise && r?.async === !1) throw new af();
				if (a || s instanceof Promise) a = (a ?? Promise.resolve()).then(async () => {
					await s, t.issues.length !== n && (Pd(t.issues, n, e), i ||= kd(t, n));
				});
				else {
					if (t.issues.length === n) continue;
					Pd(t.issues, n, e), i ||= kd(t, n);
				}
			}
			return a ? a.then(() => t) : t;
		}, n = (n, r, a) => {
			if (kd(n)) return n.aborted = !0, n;
			let o = t(r, i, a);
			if (o instanceof Promise) {
				if (a.async === !1) throw new af();
				return o.then((t) => e._zod.parse(t, a));
			}
			return e._zod.parse(o, a);
		};
		e._zod.run = (r, a) => {
			if (a.skipChecks) return e._zod.parse(r, a);
			if (a.direction === "backward") {
				let t = e._zod.parse({
					value: r.value,
					issues: []
				}, {
					...a,
					skipChecks: !0
				});
				return t instanceof Promise ? t.then((e) => n(e, r, a)) : n(t, r, a);
			}
			let o = e._zod.parse(r, a);
			if (o instanceof Promise) {
				if (a.async === !1) throw new af();
				return o.then((e) => t(e, i, a));
			}
			return t(o, i, a);
		};
	}
}, {
	get "~standard"() {
		return Ud(this, "~standard", Vp(this));
	},
	set "~standard"(e) {
		Hd(this, "~standard", e);
	}
}), zp = (e, t) => e.issues.length ? { issues: e.issues.map((e) => Fd(e, t, cf())) } : { value: e.value };
async function Bp(e, t) {
	let n = { async: !0 };
	return zp(await e._zod.run({
		value: t,
		issues: []
	}, n), n);
}
function Vp(e) {
	return {
		validate: (t) => {
			let n = { async: !1 };
			try {
				let r = e._zod.run({
					value: t,
					issues: []
				}, n);
				if (!(r instanceof Promise)) return zp(r, n);
			} catch {}
			return Bp(e, t);
		},
		vendor: "zod",
		version: 1
	};
}
var Hp = /*@__PURE__*/ G("$ZodString", (e, t) => {
	Rp.init(e, t), e._zod.pattern = t.pattern ?? dp, e._zod.parse = (n, r) => {
		if (t.coerce) try {
			n.value = String(n.value);
		} catch {}
		return typeof n.value == "string" || n.issues.push({
			expected: "string",
			code: "invalid_type",
			input: n.value,
			inst: e
		}), n;
	};
}), Up = /*@__PURE__*/ G("$ZodStringFormat", (e, t) => {
	Op.init(e, t), Hp.init(e, t);
}), Wp = /*@__PURE__*/ G("$ZodGUID", (e, t) => {
	t.pattern ??= Kf, Up.init(e, t);
}), Gp = /*@__PURE__*/ G("$ZodUUID", (e, t) => {
	if (t.version) {
		let e = {
			v1: 1,
			v2: 2,
			v3: 3,
			v4: 4,
			v5: 5,
			v6: 6,
			v7: 7,
			v8: 8
		}[t.version];
		if (e === void 0) throw Error(`Invalid UUID version: "${t.version}"`);
		t.pattern ??= qf(e);
	} else t.pattern ??= qf();
	Up.init(e, t);
}), Kp = /*@__PURE__*/ G("$ZodEmail", (e, t) => {
	t.pattern ??= Jf, Up.init(e, t);
});
function qp(e) {
	try {
		return typeof URL < "u" && typeof URL.canParse == "function" ? URL.canParse(e) : (new URL(e), !0);
	} catch {
		return !1;
	}
}
function Jp(e, t) {
	return !("normalize" in t) && !("hostname" in t) && !("protocol" in t) ? qp(e) || 2 : Yp(e, t);
}
function Yp(e, t) {
	if (!t.normalize && t.protocol?.source === rp.source && !/^https?:\/\//i.test(e)) return 1;
	try {
		if (typeof URL < "u") {
			let t = URL;
			if (typeof t.parse == "function") return t.parse(e) ?? 2;
		}
		return new URL(e);
	} catch {
		return 2;
	}
}
var Xp = /[\t\n\r]/g;
function Zp(e) {
	return e.replace(Xp, "");
}
function Qp(e, t) {
	return t.lastIndex = 0, t.test(e.hostname);
}
function $p(e, t) {
	return t.lastIndex = 0, t.test(e.protocol.endsWith(":") ? e.protocol.slice(0, -1) : e.protocol);
}
var em = /*@__PURE__*/ G("$ZodURL", (e, t) => {
	Up.init(e, t), e._zod.check = (n) => {
		try {
			let r = n.value.trim(), i = Jp(r, t);
			if (i === 1) {
				n.issues.push({
					code: "invalid_format",
					format: "url",
					note: "Invalid URL format",
					input: n.value,
					inst: e,
					continue: !t.abort
				});
				return;
			}
			if (i === 2) {
				n.issues.push({
					code: "invalid_format",
					format: "url",
					input: n.value,
					inst: e,
					continue: !t.abort
				});
				return;
			}
			if (i === !0) {
				n.value = Zp(r);
				return;
			}
			t.hostname && !Qp(i, t.hostname) && n.issues.push({
				code: "invalid_format",
				format: "url",
				note: "Invalid hostname",
				pattern: t.hostname.source,
				input: n.value,
				inst: e,
				continue: !t.abort
			}), t.protocol && !$p(i, t.protocol) && n.issues.push({
				code: "invalid_format",
				format: "url",
				note: "Invalid protocol",
				pattern: t.protocol.source,
				input: n.value,
				inst: e,
				continue: !t.abort
			}), n.value = t.normalize ? i.href : Zp(r);
			return;
		} catch {
			n.issues.push({
				code: "invalid_format",
				format: "url",
				input: n.value,
				inst: e,
				continue: !t.abort
			});
		}
	};
}), tm = /*@__PURE__*/ G("$ZodEmoji", (e, t) => {
	t.pattern ??= Xf(), Up.init(e, t);
}), nm = /*@__PURE__*/ G("$ZodNanoID", (e, t) => {
	if (t.length !== void 0 && (!Number.isInteger(t.length) || t.length < 1)) throw Error(`Invalid nanoid length: ${t.length}`);
	t.pattern ??= t.length === void 0 ? Uf : Wf(t.length), Up.init(e, t);
}), rm = /*@__PURE__*/ G("$ZodCUID", (e, t) => {
	t.pattern ??= Rf, Up.init(e, t);
}), im = /*@__PURE__*/ G("$ZodCUID2", (e, t) => {
	t.pattern ??= zf, Up.init(e, t);
}), am = /*@__PURE__*/ G("$ZodULID", (e, t) => {
	t.pattern ??= Bf, Up.init(e, t);
}), om = /*@__PURE__*/ G("$ZodXID", (e, t) => {
	t.pattern ??= Vf, Up.init(e, t);
}), sm = /*@__PURE__*/ G("$ZodKSUID", (e, t) => {
	t.pattern ??= Hf, Up.init(e, t);
}), cm = /*@__PURE__*/ G("$ZodISODateTime", (e, t) => {
	t.pattern ??= up(t), Up.init(e, t);
}), lm = /*@__PURE__*/ G("$ZodISODate", (e, t) => {
	t.pattern ??= sp, Up.init(e, t);
}), um = /*@__PURE__*/ G("$ZodISOTime", (e, t) => {
	t.pattern ??= lp(t), Up.init(e, t);
}), dm = /*@__PURE__*/ G("$ZodISODuration", (e, t) => {
	t.pattern ??= Gf, Up.init(e, t);
}), fm = /*@__PURE__*/ G("$ZodIPv4", (e, t) => {
	t.pattern ??= Zf, Up.init(e, t);
}), pm = /^[0-9a-fA-F:.]+$/;
function mm(e) {
	return pm.test(e) ? qp(`http://[${e}]`) : !1;
}
var hm = /*@__PURE__*/ G("$ZodIPv6", (e, t) => {
	t.pattern ??= Qf, Up.init(e, t), e._zod.check = (n) => {
		mm(n.value) || n.issues.push({
			code: "invalid_format",
			format: "ipv6",
			input: n.value,
			inst: e,
			continue: !t.abort
		});
	};
}), gm = /*@__PURE__*/ G("$ZodCIDRv4", (e, t) => {
	t.pattern ??= $f, Up.init(e, t);
});
function _m(e) {
	let t = e.split("/");
	if (t.length !== 2) return !1;
	let [n, r] = t;
	if (!r) return !1;
	let i = Number(r);
	return `${i}` !== r || i < 0 || i > 128 ? !1 : mm(n);
}
var vm = /*@__PURE__*/ G("$ZodCIDRv6", (e, t) => {
	t.pattern ??= ep, Up.init(e, t), e._zod.check = (n) => {
		_m(n.value) || n.issues.push({
			code: "invalid_format",
			format: "cidrv6",
			input: n.value,
			inst: e,
			continue: !t.abort
		});
	};
});
function ym(e) {
	if (e === "") return !0;
	if (/\s/.test(e) || e.length % 4 != 0) return !1;
	try {
		return atob(e), !0;
	} catch {
		return !1;
	}
}
var bm = /^[0-9a-zA-Z+/]*={0,2}$/, xm = /*@__PURE__*/ G("$ZodBase64", (e, t) => {
	t.pattern ??= bm, Up.init(e, t), e._zod.check = (n) => {
		ym(n.value) || n.issues.push({
			code: "invalid_format",
			format: "base64",
			input: n.value,
			inst: e,
			continue: !t.abort
		});
	};
}), Sm = /^[A-Za-z0-9_-]*$/;
function Cm(e) {
	if (!Sm.test(e)) return !1;
	let t = e.replace(/[-_]/g, (e) => e === "-" ? "+" : "/");
	return ym(t.padEnd(Math.ceil(t.length / 4) * 4, "="));
}
var wm = /*@__PURE__*/ G("$ZodBase64URL", (e, t) => {
	t.pattern ??= Sm, Up.init(e, t), e._zod.check = (n) => {
		Cm(n.value) || n.issues.push({
			code: "invalid_format",
			format: "base64url",
			input: n.value,
			inst: e,
			continue: !t.abort
		});
	};
}), Tm = /*@__PURE__*/ G("$ZodE164", (e, t) => {
	t.pattern ??= ip, Up.init(e, t);
});
function Em(e, t = null) {
	try {
		let n = e.split(".");
		if (n.length !== 3) return !1;
		let [r] = n;
		if (!r) return !1;
		let i = JSON.parse(atob(r));
		return !("typ" in i && i?.typ !== "JWT" || !i.alg || t && (!("alg" in i) || i.alg !== t));
	} catch {
		return !1;
	}
}
var Dm = /*@__PURE__*/ G("$ZodJWT", (e, t) => {
	Up.init(e, t), e._zod.check = (n) => {
		Em(n.value, t.alg) || n.issues.push({
			code: "invalid_format",
			format: "jwt",
			input: n.value,
			inst: e,
			continue: !t.abort
		});
	};
}), Om = /*@__PURE__*/ G("$ZodNumber", (e, t) => {
	Rp.init(e, t), e._zod.pattern = pp, e._zod.parse = (n, r) => {
		if (t.coerce) try {
			n.value = Number(n.value);
		} catch {}
		let i = n.value;
		if (typeof i == "number" && !Number.isNaN(i) && Number.isFinite(i)) return n;
		let a = typeof i == "number" ? Number.isNaN(i) ? "NaN" : Number.isFinite(i) ? void 0 : String(i) : void 0;
		return n.issues.push({
			expected: "number",
			code: "invalid_type",
			input: i,
			inst: e,
			...a ? { received: a } : {}
		}), n;
	};
}), km = /*@__PURE__*/ G("$ZodNumberFormat", (e, t) => {
	wp.init(e, t), Om.init(e, t);
}), Am = /*@__PURE__*/ G("$ZodBoolean", (e, t) => {
	Rp.init(e, t), e._zod.pattern = mp, e._zod.parse = (n, r) => {
		if (t.coerce) try {
			n.value = !!n.value;
		} catch {}
		let i = n.value;
		return typeof i == "boolean" || n.issues.push({
			expected: "boolean",
			code: "invalid_type",
			input: i,
			inst: e
		}), n;
	};
}), jm = /*@__PURE__*/ G("$ZodNull", (e, t) => {
	Rp.init(e, t), e._zod.pattern = hp, e._zod.values = new Set([null]), e._zod.parse = (t, n) => {
		let r = t.value;
		return r === null || t.issues.push({
			expected: "null",
			code: "invalid_type",
			input: r,
			inst: e
		}), t;
	};
}), Mm = /*@__PURE__*/ G("$ZodUnknown", (e, t) => {
	Rp.init(e, t), e._zod.parse = (e) => e;
}), Nm = /*@__PURE__*/ G("$ZodNever", (e, t) => {
	Rp.init(e, t), e._zod.parse = (t, n) => (t.issues.push({
		expected: "never",
		code: "invalid_type",
		input: t.value,
		inst: e
	}), t);
});
function Pm(e, t) {
	let n = Nd(e._zod.def.checks);
	if (!n.length) return;
	let r = Math.min(...n.map((e) => e[0])), i = e._zod.parse;
	e._zod.parse = (n, a) => {
		let o = t(n.value);
		if (o > r && !a?.skipChecks && a?.direction !== "backward") {
			for (let [t, r] of Nd(e._zod.def.checks)) if (o > t && r._zod.def.when(n)) {
				let t = n.issues.length;
				return r._zod.check(n), n.issues[t].continue = !1, Pd(n.issues, t, e), n;
			}
		}
		return i(n, a);
	};
}
var Fm = (e) => Array.isArray(e) ? e.length : -1;
function Im(e, t, n) {
	e.issues.length && t.issues.push(...jd(n, e.issues)), t.value[n] = e.value;
}
var Lm = /*@__PURE__*/ G("$ZodArray", (e, t) => {
	Rp.init(e, t);
	let n = sf.memoizer;
	n?.attach(e), e._zod.parse = (r, i) => {
		let a = r.value;
		if (!Array.isArray(a)) return r.issues.push({
			expected: "array",
			code: "invalid_type",
			input: a,
			inst: e
		}), r;
		r.value = n ? n.alloc(e, r, Array(a.length), i) : Array(a.length);
		let o = [], s = i?.abortEarly;
		for (let e = 0; e < a.length; e++) {
			let n = a[e], c = t.element._zod.run({
				value: n,
				issues: []
			}, i);
			if (c instanceof Promise) o.push(c.then((t) => Im(t, r, e)));
			else if (Im(c, r, e), s && c.issues.length !== 0 && kd(c)) break;
		}
		return o.length ? Promise.all(o).then(() => r) : r;
	}, Pm(e, Fm);
});
function Rm(e, t, n, r, i, a) {
	let o = n in r, s = a === "optional";
	if (!(!o && s && i === "optional")) {
		if (e.issues.length) {
			if (i !== void 0 && s && !o) return;
			t.issues.push(...jd(n, e.issues));
		}
		if (!o && i === void 0) {
			e.issues.length || t.issues.push({
				code: "invalid_type",
				expected: "nonoptional",
				input: void 0,
				path: [n]
			});
			return;
		}
		e.value === void 0 ? (o || i === "defaulted" && !s) && (t.value[n] = void 0) : t.value[n] = e.value;
	}
}
var zm = [];
function Bm(e) {
	let t = Object.keys(e.shape), n = Object.getOwnPropertySymbols(e.shape), r = n.length ? n : zm, i = r.length ? [...t, ...r] : t;
	for (let t of i) if (!e.shape?.[t]?._zod?.traits?.has("$ZodType")) throw Error(`Invalid element at key "${String(t)}": expected a Zod schema`);
	let a = _d(e.shape);
	return {
		...e,
		allKeys: i,
		symbolKeys: r,
		keySet: new Set(t),
		numKeys: t.length,
		optionalKeys: new Set(a)
	};
}
function Vm(e, t, n, r, i, a, o) {
	let s = [], c = i.keySet, l = i.catchall._zod, u = l.def.type, d = l.optin, f = l.optout, p = 0;
	for (let i in t) {
		if (o && n.issues.length !== p) {
			if (kd(n, p)) break;
			p = n.issues.length;
		}
		if (c.has(i)) continue;
		if (i === "__proto__") {
			u === "never" && s.push(i);
			continue;
		}
		if (u === "never") {
			s.push(i);
			continue;
		}
		let a = l.run({
			value: t[i],
			issues: []
		}, r);
		a instanceof Promise ? e.push(a.then((e) => Rm(e, n, i, t, d, f))) : Rm(a, n, i, t, d, f);
	}
	return s.length && n.issues.push({
		code: "unrecognized_keys",
		keys: s,
		input: t,
		inst: a,
		continue: !0
	}), e.length ? Promise.all(e).then(() => n) : n;
}
var Hm = /*@__PURE__*/ G("$ZodObject", (e, t) => {
	Rp.init(e, t);
	let n = Object.getOwnPropertyDescriptor(t, "shape"), r = n?.get ? n.get.raw : t.shape ?? {};
	if (r) {
		let e = () => {
			let n = { ...r };
			return Object.defineProperty(t, "shape", { value: n }), e.raw = n, n;
		};
		e.raw = r, Object.defineProperty(t, "shape", { get: e });
	}
	let i = Ju(() => Bm(t));
	Xd(e, "propValues", (e) => {
		let t = e.def.shape, n = {};
		for (let e in t) {
			let r = t[e]._zod;
			if (r.values) {
				Object.prototype.hasOwnProperty.call(n, e) || Qu(n, e, /* @__PURE__ */ new Set());
				for (let t of r.values) n[e].add(t);
				r.optin !== void 0 && n[e].add(void 0);
			}
		}
		return n;
	});
	let a = ld, o = t.catchall, s, c = sf.memoizer;
	c?.attach(e), e._zod.parse = (t, n) => {
		s ??= i.value;
		let r = t.value;
		if (!a(r)) return t.issues.push({
			expected: "object",
			code: "invalid_type",
			input: r,
			inst: e
		}), t;
		t.value = c ? c.alloc(e, t, {}, n) : {};
		let l = [], u = s.shape, d = n?.abortEarly, f = t.issues.length;
		for (let e of s.allKeys) {
			if (d && t.issues.length !== f) {
				if (kd(t, f)) break;
				f = t.issues.length;
			}
			if (e === "__proto__") continue;
			let i = u[e], a = i._zod.optin, o = i._zod.optout, s = i._zod.run({
				value: r[e],
				issues: []
			}, n);
			s instanceof Promise ? l.push(s.then((n) => Rm(n, t, e, r, a, o))) : Rm(s, t, e, r, a, o);
		}
		return o ? Vm(l, r, t, n, i.value, e, d === !0) : l.length ? Promise.all(l).then(() => t) : t;
	};
}), Um = /*@__PURE__*/ G("$ZodObjectJIT", (e, t) => {
	Hm.init(e, t);
	let n = e._zod.parse, r = Ju(() => Bm(t)), i = sf.memoizer, a = (t) => {
		let n = r.value, a = n.symbolKeys, o = new Ip(["payload", "ctx"], {
			shape: t,
			inst: e,
			memo: i,
			syms: a
		}), s = (e) => `shape[${e}]._zod.run({ value: input[${e}], issues: [] }, ctx)`, c = (e, t) => `
          let ${e}_ab = false;
          for (let i = 0; i < ${e}.issues.length; i++) {
            const iss = ${e}.issues[i];
            iss.path = iss.path ? [${t}, ...iss.path] : [${t}];
            payload.issues.push(iss);
            if (iss.continue !== true) ${e}_ab = true;
          }
          if (${e}_ab && ctx && ctx.abortEarly) {
            payload.value = newResult;
            return payload;
          }`;
		o.write("const input = payload.value;");
		let l = Object.create(null), u = 0;
		for (let e of n.allKeys) l[e] = `key_${u++}`;
		o.write(i ? "const newResult = memo.alloc(inst, payload, {}, ctx);" : "const newResult = {};");
		for (let e of n.allKeys) {
			if (e === "__proto__") continue;
			let n = l[e], r = typeof e == "symbol" ? `syms[${a.indexOf(e)}]` : od(e), i = `${r} in input`, u = t[e], d = u?._zod?.optin, f = d !== void 0, p = u?._zod?.optout === "optional";
			if (o.write(`const ${n} = ${s(r)};`), f && p) {
				let e = d === "optional" ? `${n}_present` : `${n}.value !== undefined || ${n}_present`;
				o.write(`
        const ${n}_present = ${i};
        if (!${n}.issues.length || ${n}_present) {
          if (${n}.issues.length) {${c(n, r)}
          }

          if (${e}) {
            newResult[${r}] = ${n}.value;
          }
        }

      `);
			} else f ? (o.write(`
        if (${n}.issues.length) {${c(n, r)}
        }
      `), d === "defaulted" ? o.write(`newResult[${r}] = ${n}.value;`) : o.write(`
        if (${n}.value !== undefined || ${i}) {
          newResult[${r}] = ${n}.value;
        }
      `)) : o.write(`
        const ${n}_present = ${i};
        if (${n}.issues.length) {${c(n, r)}
        }
        if (!${n}_present && !${n}.issues.length) {
          payload.issues.push({
            code: "invalid_type",
            expected: "nonoptional",
            input: undefined,
            path: [${r}]
          });
          if (ctx && ctx.abortEarly) {
            payload.value = newResult;
            return payload;
          }
        }

        if (${n}_present) {
          newResult[${r}] = ${n}.value;
        }

      `);
		}
		return o.write("payload.value = newResult;"), o.write("return payload;"), o.compile();
	}, o, s = ld, c = !sf.jitless, l = c && ud.value, u = t.catchall, d;
	e._zod.parse = (i, f) => {
		d ??= r.value;
		let p = i.value;
		return s(p) ? c && l && f?.async === !1 && f.jitless !== !0 ? (o ||= a(t.shape), i = o(i, f), u ? Vm([], p, i, f, d, e, f?.abortEarly === !0) : i) : n(i, f) : (i.issues.push({
			expected: "object",
			code: "invalid_type",
			input: p,
			inst: e
		}), i);
	};
});
function Wm(e, t, n, r) {
	for (let n of e) if (n.issues.length === 0) return t.value = n.value, t;
	let i = e.filter((e) => !kd(e));
	return i.length === 1 ? (t.value = i[0].value, i[0]) : (t.issues.push({
		code: "invalid_union",
		input: t.value,
		inst: n,
		errors: e.map((e) => e.issues.map((e) => Fd(e, r, cf())))
	}), t);
}
var Gm = /*@__PURE__*/ G("$ZodUnion", (e, t) => {
	Rp.init(e, t), Xd(e, "optin", (e) => e.def.options.some((e) => e._zod.optin === "defaulted") ? "defaulted" : e.def.options.some((e) => e._zod.optin !== void 0) ? "optional" : void 0), Xd(e, "optout", (e) => e.def.options.some((e) => e._zod.optout === "optional") ? "optional" : void 0), Xd(e, "values", (e) => {
		if (e.def.options.every((e) => e._zod.values)) return new Set(e.def.options.flatMap((e) => Array.from(e._zod.values)));
	}), Xd(e, "pattern", (e) => {
		if (e.def.options.every((e) => e._zod.pattern)) {
			let t = e.def.options.map((e) => e._zod.pattern);
			return RegExp(`^(${t.map((e) => Xu(e.source)).join("|")})$`);
		}
	});
	let n = t.options.length === 1 ? t.options[0]._zod.run : null;
	e._zod.parse = (r, i) => {
		if (n) return n(r, i);
		let a = !1, o = [];
		for (let e of t.options) {
			let t = e._zod.run({
				value: r.value,
				issues: []
			}, i);
			if (t instanceof Promise) o.push(t), a = !0;
			else {
				if (t.issues.length === 0) return t;
				o.push(t);
			}
		}
		return a ? Promise.all(o).then((t) => Wm(t, r, e, i)) : Wm(o, r, e, i);
	};
});
function Km(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of e.options) {
		let r = n._zod.propValues?.[e.discriminator];
		if (!r || r.size === 0) throw Error(`Invalid discriminated union option at index "${e.options.indexOf(n)}"`);
		for (let e of r) if (t.has(e)) {
			if (e !== void 0) throw Error(`Duplicate discriminator value "${String(e)}"`);
			t.set(e, null);
		} else t.set(e, n);
	}
	return t;
}
var qm = /*@__PURE__*/ G("$ZodDiscriminatedUnion", (e, t) => {
	t.inclusive = !1, Gm.init(e, t);
	let n = e._zod.parse;
	Xd(e, "propValues", (e) => {
		let t = {}, n = 0;
		for (let r of e.def.options) {
			let i = r._zod.propValues;
			if (!i || Object.keys(i).length === 0) throw Error(`Invalid discriminated union option at index "${e.def.options.indexOf(r)}"`);
			i[e.def.discriminator]?.has(void 0) && n++;
			for (let [e, n] of Object.entries(i)) {
				Object.prototype.hasOwnProperty.call(t, e) || Qu(t, e, /* @__PURE__ */ new Set());
				for (let r of n) t[e].add(r);
			}
		}
		return !e.def.unionFallback && n > 1 && t[e.def.discriminator]?.delete(void 0), t;
	}), t.options.forEach((e, n) => {
		let r = $u(e._zod.def);
		if (r && !Object.prototype.hasOwnProperty.call(r, t.discriminator)) throw Error(`Invalid discriminated union option at index "${n}"`);
	});
	let r = Ju(() => Km(t));
	e._zod.parse = (i, a) => {
		let o = i.value;
		if (!ld(o)) return i.issues.push({
			code: "invalid_type",
			expected: "object",
			input: o,
			inst: e
		}), i;
		let s = o?.[t.discriminator], c = r.value.get(s);
		return c && (s !== void 0 || a.direction !== "backward") ? c._zod.run(i, a) : t.unionFallback || a.direction === "backward" ? n(i, a) : (i.issues.push({
			code: "invalid_union",
			errors: [],
			note: "No matching discriminator",
			discriminator: t.discriminator,
			options: Array.from(r.value.keys()).filter((e) => r.value.get(e) !== null),
			input: o,
			path: [t.discriminator],
			inst: e
		}), i);
	};
}), Jm = /*@__PURE__*/ G("$ZodIntersection", (e, t) => {
	Rp.init(e, t), e._zod.parse = (e, n) => {
		let r = e.value, i = t.left._zod.run({
			value: r,
			issues: []
		}, n), a = t.right._zod.run({
			value: r,
			issues: []
		}, n);
		return i instanceof Promise || a instanceof Promise ? Promise.all([i, a]).then(([t, n]) => Xm(e, t, n)) : Xm(e, i, a);
	};
});
function Ym(e, t) {
	if (e === t || e instanceof Date && t instanceof Date && +e == +t) return {
		valid: !0,
		data: e
	};
	if (dd(e) && dd(t)) {
		let n = Object.keys(t), r = Object.keys(e).filter((e) => n.indexOf(e) !== -1), i = {
			...e,
			...t
		};
		Object.prototype.hasOwnProperty.call(i, "__proto__") && delete i.__proto__;
		for (let n of r) {
			if (n === "__proto__") continue;
			let r = Ym(e[n], t[n]);
			if (!r.valid) return {
				valid: !1,
				mergeErrorPath: [n, ...r.mergeErrorPath]
			};
			i[n] = r.data;
		}
		return {
			valid: !0,
			data: i
		};
	}
	if (Array.isArray(e) && Array.isArray(t)) {
		if (e.length !== t.length) return {
			valid: !1,
			mergeErrorPath: []
		};
		let n = [];
		for (let r = 0; r < e.length; r++) {
			let i = e[r], a = t[r], o = Ym(i, a);
			if (!o.valid) return {
				valid: !1,
				mergeErrorPath: [r, ...o.mergeErrorPath]
			};
			n.push(o.data);
		}
		return {
			valid: !0,
			data: n
		};
	}
	return {
		valid: !1,
		mergeErrorPath: []
	};
}
function Xm(e, t, n) {
	let r = /* @__PURE__ */ new Map(), i, a = /* @__PURE__ */ new Map(), o = (e, t) => {
		let n;
		if (e.code === "unrecognized_keys" && !e.path?.length) i ??= e, n = e.keys;
		else if (e.code === "invalid_key" && e.origin === "record" && e.path?.length === 1) {
			let t = String(e.path[0]);
			a.has(t) || a.set(t, e), n = [t];
		} else return !1;
		for (let e of n) r.has(e) || r.set(e, {}), r.get(e)[t] = !0;
		return !0;
	};
	for (let n of t.issues) o(n, "l") || e.issues.push(n);
	for (let t of n.issues) o(t, "r") || e.issues.push(t);
	let s = [...r].filter(([, e]) => e.l && e.r).map(([e]) => e);
	if (s.length) {
		let t = i ? s.filter((e) => i.keys.includes(e)) : [];
		t.length && e.issues.push({
			...i,
			keys: t
		});
		for (let n of s) !t.includes(n) && a.has(n) && e.issues.push(a.get(n));
	}
	let c = Ym(t.value, n.value);
	if (!c.valid) {
		if (kd(e)) return e;
		throw Error(`Unmergable intersection. Error path: ${JSON.stringify(c.mergeErrorPath)}`);
	}
	return e.value = c.data, e;
}
var Zm = /*@__PURE__*/ G("$ZodTuple", (e, t) => {
	Rp.init(e, t);
	let n = t.items, r = sf.memoizer;
	r?.attach(e), e._zod.parse = (i, a) => {
		let o = i.value;
		if (!Array.isArray(o)) return i.issues.push({
			input: o,
			inst: e,
			expected: "tuple",
			code: "invalid_type"
		}), i;
		i.value = r ? r.alloc(e, i, [], a) : [];
		let s = [], c = Qm(n, "optin"), l = Qm(n, "optout");
		if (!t.rest) {
			if (o.length < c) return i.issues.push({
				code: "too_small",
				minimum: c,
				inclusive: !0,
				input: o,
				inst: e,
				origin: "array"
			}), i;
			o.length > n.length && i.issues.push({
				code: "too_big",
				maximum: n.length,
				inclusive: !0,
				input: o,
				inst: e,
				origin: "array"
			});
		}
		let u = Array(n.length), d = t.rest ? a?.abortEarly : void 0, f = !1;
		for (let e = 0; e < n.length; e++) {
			let t = n[e]._zod.run({
				value: o[e],
				issues: []
			}, a);
			t instanceof Promise ? s.push(t.then((t) => {
				u[e] = t;
			})) : (u[e] = t, d && !f && t.issues.length && (f = kd(t)));
		}
		if (t.rest && !f) {
			let e = n.length - 1, r = o.slice(n.length), c = i.issues.length;
			for (let n of r) {
				if (d && i.issues.length !== c) {
					if (kd(i, c)) break;
					c = i.issues.length;
				}
				e++;
				let r = t.rest._zod.run({
					value: n,
					issues: []
				}, a);
				r instanceof Promise ? s.push(r.then((t) => $m(t, i, e))) : $m(r, i, e);
			}
		}
		return s.length ? Promise.all(s).then(() => eh(u, i, n, o, l)) : eh(u, i, n, o, l);
	};
});
function Qm(e, t) {
	for (let n = e.length - 1; n >= 0; n--) if (!(t === "optin" ? e[n]._zod.optin !== void 0 : e[n]._zod.optout === "optional")) return n + 1;
	return 0;
}
function $m(e, t, n) {
	e.issues.length && t.issues.push(...jd(n, e.issues)), t.value[n] = e.value;
}
function eh(e, t, n, r, i) {
	for (let a = 0; a < n.length; a++) {
		let o = e[a], s = a < r.length;
		if (!s && a >= i && n[a]._zod.optin === "optional") {
			t.value.length = a;
			break;
		}
		if (o.issues.length) {
			if (!s && a >= i) {
				t.value.length = a;
				break;
			}
			t.issues.push(...jd(a, o.issues));
		}
		t.value[a] = o.value;
	}
	for (let e = t.value.length - 1; e >= r.length && n[e]._zod.optout === "optional" && t.value[e] === void 0; e--) t.value.length = e;
	return t;
}
var th = /*@__PURE__*/ G("$ZodRecord", (e, t) => {
	Rp.init(e, t);
	let n = sf.memoizer;
	n?.attach(e), e._zod.parse = (r, i) => {
		let a = r.value;
		if (!dd(a)) return r.issues.push({
			expected: "record",
			code: "invalid_type",
			input: a,
			inst: e
		}), r;
		let o = [], s = t.keyType._zod.values;
		if (s && !t.partial) {
			r.value = n ? n.alloc(e, r, {}, i) : {};
			let c = /* @__PURE__ */ new Set();
			for (let n of s) if (typeof n == "string" || typeof n == "number" || typeof n == "symbol") {
				if (c.add(typeof n == "number" ? n.toString() : n), n === "__proto__") continue;
				let s = t.keyType._zod.run({
					value: n,
					issues: []
				}, i);
				if (s instanceof Promise) throw Error("Async schemas not supported in object keys currently");
				if (s.issues.length) {
					r.issues.push({
						code: "invalid_key",
						origin: "record",
						issues: s.issues.map((e) => Fd(e, i, cf())),
						input: n,
						path: [n],
						inst: e
					});
					continue;
				}
				let l = s.value;
				if (l === "__proto__") continue;
				let u = t.valueType._zod.run({
					value: a[n],
					issues: []
				}, i);
				u instanceof Promise ? o.push(u.then((e) => {
					e.issues.length && r.issues.push(...jd(n, e.issues)), r.value[l] = e.value;
				})) : (u.issues.length && r.issues.push(...jd(n, u.issues)), r.value[l] = u.value);
			}
			let l;
			for (let e in a) if (!c.has(e)) if (t.mode === "loose") {
				if (e === "__proto__") continue;
				r.value[e] = a[e];
			} else l ??= [], l.push(e);
			l && l.length > 0 && r.issues.push({
				code: "unrecognized_keys",
				input: a,
				inst: e,
				keys: l,
				continue: !0
			});
		} else {
			r.value = n ? n.alloc(e, r, {}, i) : {};
			let c;
			for (let n of Reflect.ownKeys(a)) {
				if (n === "__proto__" || !Object.prototype.propertyIsEnumerable.call(a, n)) continue;
				let l = t.keyType._zod.run({
					value: n,
					issues: []
				}, i);
				if (l instanceof Promise) throw Error("Async schemas not supported in object keys currently");
				if (typeof n == "string" && pp.test(n) && l.issues.length) {
					let e = t.keyType._zod.run({
						value: Number(n),
						issues: []
					}, i);
					if (e instanceof Promise) throw Error("Async schemas not supported in object keys currently");
					e.issues.length === 0 && (l = e);
				}
				if (l.issues.length) {
					t.mode === "loose" ? r.value[n] = a[n] : s ? (c ??= [], c.push(n)) : r.issues.push({
						code: "invalid_key",
						origin: "record",
						issues: l.issues.map((e) => Fd(e, i, cf())),
						input: n,
						path: [n],
						inst: e
					});
					continue;
				}
				let u = l.value;
				if (u === "__proto__") continue;
				let d = t.valueType._zod.run({
					value: a[n],
					issues: []
				}, i);
				d instanceof Promise ? o.push(d.then((e) => {
					e.issues.length && r.issues.push(...jd(n, e.issues)), r.value[u] = e.value;
				})) : (d.issues.length && r.issues.push(...jd(n, d.issues)), r.value[u] = d.value);
			}
			c && c.length > 0 && r.issues.push({
				code: "unrecognized_keys",
				input: a,
				inst: e,
				keys: c,
				continue: !0
			});
		}
		return o.length ? Promise.all(o).then(() => r) : r;
	};
}), nh = /*@__PURE__*/ G("$ZodEnum", (e, t) => {
	Rp.init(e, t);
	let n = Wu(t.entries), r = new Set(n);
	e._zod.values = r, Xd(e, "pattern", (e) => {
		let t = Wu(e.def.entries).filter((e) => pd.has(typeof e));
		return RegExp(t.length ? `^(${t.map((e) => md(e.toString())).join("|")})$` : "^[^\\s\\S]$");
	}), e._zod.parse = (t, i) => {
		let a = t.value;
		return r.has(a) || t.issues.push({
			code: "invalid_value",
			values: n,
			input: a,
			inst: e
		}), t;
	};
}), rh = /*@__PURE__*/ G("$ZodLiteral", (e, t) => {
	Rp.init(e, t);
	let n = new Set(t.values);
	e._zod.values = n, Xd(e, "pattern", (e) => {
		let t = e.def.values;
		return RegExp(t.length ? `^(${t.map((e) => typeof e == "string" ? md(e) : e ? md(e.toString()) : String(e)).join("|")})$` : "^[^\\s\\S]$");
	}), e._zod.parse = (r, i) => {
		let a = r.value;
		return n.has(a) || r.issues.push({
			code: "invalid_value",
			values: t.values,
			input: a,
			inst: e
		}), r;
	};
}), ih = /*@__PURE__*/ G("$ZodTransform", (e, t) => {
	Rp.init(e, t), e._zod.optin = "optional", sf.memoizer?.guard(e), e._zod.parse = (n, r) => {
		if (r.direction === "backward") throw new of(e.constructor.name);
		let i = t.transform(n.value, n);
		if (r.async) return (i instanceof Promise ? i : Promise.resolve(i)).then((e) => (n.value = e, n));
		if (i instanceof Promise) throw new af();
		return n.value = i, n;
	};
});
function ah(e, t) {
	return e.value = t.issues.length ? void 0 : t.value, e;
}
var oh = /*@__PURE__*/ G("$ZodOptional", (e, t) => {
	Rp.init(e, t), Xd(e, "optin", (e) => e.def.innerType._zod.optin === "defaulted" ? "defaulted" : "optional"), e._zod.optout = "optional", Xd(e, "values", (e) => {
		let t = e.def.innerType._zod.values;
		return t ? new Set([...t, void 0]) : void 0;
	}), Xd(e, "pattern", (e) => {
		let t = e.def.innerType._zod.pattern;
		return t ? RegExp(`^(${Xu(t.source)})?$`) : void 0;
	}), e._zod.parse = (e, n) => {
		if (e.value === void 0) {
			if (t.innerType._zod.optin !== "defaulted") return e;
			let r = t.innerType._zod.run({
				value: e.value,
				issues: []
			}, n);
			return r instanceof Promise ? r.then((t) => ah(e, t)) : ah(e, r);
		}
		return t.innerType._zod.run(e, n);
	};
}), sh = /*@__PURE__*/ G("$ZodExactOptional", (e, t) => {
	oh.init(e, t), Xd(e, "values", (e) => e.def.innerType._zod.values), Xd(e, "pattern", (e) => e.def.innerType._zod.pattern), e._zod.parse = (e, n) => t.innerType._zod.run(e, n);
}), ch = /*@__PURE__*/ G("$ZodNullable", (e, t) => {
	Rp.init(e, t), Xd(e, "optin", (e) => e.def.innerType._zod.optin), Xd(e, "optout", (e) => e.def.innerType._zod.optout), Xd(e, "pattern", (e) => {
		let t = e.def.innerType._zod.pattern;
		return t ? RegExp(`^(${Xu(t.source)}|null)$`) : void 0;
	}), Xd(e, "values", (e) => e.def.innerType._zod.values ? new Set([...e.def.innerType._zod.values, null]) : void 0), e._zod.parse = (e, n) => e.value === null ? e : t.innerType._zod.run(e, n);
}), lh = /*@__PURE__*/ G("$ZodDefault", (e, t) => {
	Rp.init(e, t), e._zod.optin = "defaulted", Xd(e, "values", (e) => e.def.innerType._zod.values), e._zod.parse = (e, n) => {
		if (n.direction === "backward") return t.innerType._zod.run(e, n);
		if (e.value === void 0) return e.value = t.defaultValue, e;
		let r = t.innerType._zod.run(e, n);
		return r instanceof Promise ? r.then((e) => uh(e, t)) : uh(r, t);
	};
});
function uh(e, t) {
	return e.value === void 0 && (e.value = t.defaultValue), e;
}
var dh = /*@__PURE__*/ G("$ZodPrefault", (e, t) => {
	Rp.init(e, t), e._zod.optin = "defaulted", Xd(e, "values", (e) => e.def.innerType._zod.values), e._zod.parse = (e, n) => (n.direction === "backward" || e.value === void 0 && (e.value = t.defaultValue), t.innerType._zod.run(e, n));
}), fh = /*@__PURE__*/ G("$ZodNonOptional", (e, t) => {
	Rp.init(e, t), Xd(e, "values", (e) => {
		let t = e.def.innerType._zod.values;
		return t ? new Set([...t].filter((e) => e !== void 0)) : void 0;
	}), e._zod.parse = (n, r) => {
		let i = t.innerType._zod.run(n, r);
		return i instanceof Promise ? i.then((t) => ph(t, e)) : ph(i, e);
	};
});
function ph(e, t) {
	return !e.issues.length && e.value === void 0 && e.issues.push({
		code: "invalid_type",
		expected: "nonoptional",
		input: e.value,
		inst: t
	}), e;
}
function mh(e, t, n, r) {
	return t.issues.length ? (e.value = n.catchValue({
		...t,
		value: e.value,
		error: { issues: t.issues.map((e) => Fd(e, r, cf())) },
		input: e.value
	}), e) : (e.value = t.value, t.memo && (e.memo = !0), e);
}
var hh = /*@__PURE__*/ G("$ZodCatch", (e, t) => {
	Rp.init(e, t), Xd(e, "optin", (e) => e.def.innerType._zod.optin === "defaulted" ? "defaulted" : "optional"), Xd(e, "optout", (e) => e.def.innerType._zod.optout), Xd(e, "values", (e) => e.def.innerType._zod.values), e._zod.parse = (e, n) => {
		if (n.direction === "backward") return t.innerType._zod.run(e, n);
		let r = t.innerType._zod.run({
			value: e.value,
			issues: []
		}, n);
		return r instanceof Promise ? r.then((r) => mh(e, r, t, n)) : mh(e, r, t, n);
	};
}), gh = /*@__PURE__*/ G("$ZodPipe", (e, t) => {
	Rp.init(e, t), Xd(e, "values", (e) => e.def.in._zod.values), Xd(e, "optin", (e) => e.def.in._zod.optin), Xd(e, "optout", (e) => e.def.out._zod.optout), Xd(e, "propValues", (e) => e.def.in._zod.propValues), e._zod.parse = (e, n) => {
		if (n.direction === "backward") {
			let r = t.out._zod.run(e, n);
			return r instanceof Promise ? r.then((e) => _h(e, t.in, n)) : _h(r, t.in, n);
		}
		let r = t.in._zod.run(e, n);
		return r instanceof Promise ? r.then((e) => _h(e, t.out, n)) : _h(r, t.out, n);
	};
});
function _h(e, t, n) {
	return e.issues.some((e) => e.code !== "unrecognized_keys") ? (e.aborted = !0, e) : t._zod.run({
		value: e.value,
		issues: e.issues
	}, n);
}
var vh = /*@__PURE__*/ G("$ZodReadonly", (e, t) => {
	Rp.init(e, t), Xd(e, "propValues", (e) => e.def.innerType._zod.propValues), Xd(e, "values", (e) => e.def.innerType._zod.values), Xd(e, "optin", (e) => e.def.innerType?._zod?.optin), Xd(e, "optout", (e) => e.def.innerType?._zod?.optout), e._zod.parse = (e, n) => {
		if (n.direction === "backward") return t.innerType._zod.run(e, n);
		let r = t.innerType._zod.run(e, n);
		return r instanceof Promise ? r.then(yh) : yh(r);
	};
});
function yh(e) {
	return e.memo || (e.value = Object.freeze(e.value)), e;
}
var bh = /*@__PURE__*/ G("$ZodCustom", (e, t) => {
	vp.init(e, t), Rp.init(e, t), e._zod.parse = (e, t) => e, e._zod.check = (n) => {
		let r = n.value, i = t.fn(r);
		if (i instanceof Promise) return i.then((t) => xh(t, n, r, e));
		xh(i, n, r, e);
	};
});
function xh(e, t, n, r) {
	if (!e) {
		let e = {
			code: "custom",
			input: n,
			inst: r,
			path: [...r._zod.def.path ?? []],
			continue: !r._zod.def.abort
		};
		r._zod.def.params && (e.params = r._zod.def.params), t.issues.push(Bd(e));
	}
}
//#endregion
//#region ../../../../../../private/tmp/pencil-anime-dependencies/node_modules/zod/v4/core/memoizer.js
var Sh = class extends Error {
	constructor() {
		super("Cannot parse a reference cycle that closes through a transform"), this.name = "ZodCyclicError";
	}
}, Ch = "~memo", wh = [];
function Th(e) {
	return typeof e == "object" && !!e;
}
function Eh(e) {
	return e.map((e) => e.path ? {
		...e,
		path: e.path.slice()
	} : { ...e });
}
var Dh = /*@__PURE__*/ new WeakMap(), Oh = 0, kh = 1, Ah = 2;
function jh(e, t, n) {
	let r = Dh.get(e);
	if (r !== void 0) return r ? Ah : Oh;
	if (t.has(e)) return Ah;
	t.add(e);
	let i = Oh, a = (e) => {
		if (i !== Ah && e?._zod) {
			let r = jh(e, t, n);
			r > i && (i = r);
		}
	}, o = (e, r) => {
		let i = Oh;
		for (let a of Reflect.ownKeys(e)) {
			let o = Object.getOwnPropertyDescriptor(e, a);
			if (r && !o.enumerable) continue;
			let s = o.get ? kh : o.value?._zod ? jh(o.value, t, n) : Oh;
			s > i && (i = s);
		}
		return i;
	}, s = (e) => {
		e > i && (i = e);
	}, c = e._zod.def;
	switch (c.type) {
		case "object": {
			let e = $u(c);
			s(e ? o(e, !0) : kh), a(c.catchall);
			break;
		}
		case "array":
			a(c.element);
			break;
		case "tuple":
			for (let e of c.items) a(e);
			a(c.rest);
			break;
		case "record":
		case "map":
			a(c.keyType), a(c.valueType);
			break;
		case "set":
			a(c.valueType);
			break;
		case "union":
			for (let e of c.options) a(e);
			break;
		case "intersection":
			a(c.left), a(c.right);
			break;
		case "optional":
		case "nullable":
		case "default":
		case "prefault":
		case "catch":
		case "readonly":
		case "nonoptional":
		case "promise":
		case "success":
			a(c.innerType);
			break;
		case "pipe":
			a(c.in), a(c.out);
			break;
		case "function":
			a(c.input), a(c.output);
			break;
		case "lazy": {
			let r = c._cachedInner ?? (n ? e._zod.innerType : void 0);
			s(r ? jh(r, t, !1) : kh);
			break;
		}
		case "template_literal":
		case "string":
		case "number":
		case "int":
		case "boolean":
		case "bigint":
		case "symbol":
		case "undefined":
		case "null":
		case "void":
		case "never":
		case "any":
		case "unknown":
		case "date":
		case "nan":
		case "enum":
		case "literal":
		case "file":
		case "transform":
		case "custom": break;
		default: for (let e in c) {
			let t = Object.getOwnPropertyDescriptor(c, e);
			if (!t || t.get) continue;
			let n = t.value;
			if (!(!n || typeof n != "object")) {
				if (n._zod) a(n);
				else if (Array.isArray(n)) for (let e of n) a(e);
			}
		}
	}
	return t.delete(e), Mh(e, i);
}
function Mh(e, t) {
	return t !== kh && Dh.set(e, t === Ah), t;
}
function Nh(e, t) {
	let n = e.buckets.get(t);
	return n || (n = /* @__PURE__ */ new WeakMap(), e.buckets.set(t, n)), n;
}
var Ph, Fh = [], Ih = {
	alloc(e, t, n) {
		let r = Ph;
		if (!r) return n;
		Ph = void 0;
		let i = {
			value: n,
			issues: null
		};
		return r.set(t.value, i), Fh.push(i), n;
	},
	guard(e) {
		var t;
		(t = e._zod).deferred ?? (t.deferred = []), e._zod.deferred.push(() => {
			let t = e._zod.parse, n = (e, n) => {
				if (n.direction !== "backward" && Rh(n, e.value)) throw new Sh();
				return t(e, n);
			};
			e._zod.parse = n, e._zod.run === t && (e._zod.run = n);
		});
	},
	attach(e) {
		var t;
		let n, r = !1, i, a;
		(t = e._zod).deferred ?? (t.deferred = []), e._zod.deferred.push(() => {
			let t = e._zod.parse, o = (s, c) => {
				if (n === void 0) {
					let i = jh(e, /* @__PURE__ */ new Set(), !1);
					if (i === Oh) return e._zod.parse = t, e._zod.run === o && (e._zod.run = t), t(s, c);
					i === Ah || r ? n = !0 : r = !0;
				}
				let l = s.value;
				if (!Th(l)) return t(s, c);
				let u = c[Ch];
				u || (u = {
					buckets: /* @__PURE__ */ new WeakMap(),
					backEdges: void 0
				}, c[Ch] = u);
				let d;
				i === c ? d = a : (d = Nh(u, e), i = c, a = d);
				let f = d.get(l);
				if (f) return s.value = f.value, f.issues ? f.issues.length && s.issues.push(...Eh(f.issues)) : (s.memo = !0, u.backEdges ??= /* @__PURE__ */ new WeakSet(), u.backEdges.add(f.value)), s;
				Ph = d;
				let p = Fh.length, m = t(s, c);
				Ph = void 0;
				let h = Fh.length > p ? Fh.pop() : void 0;
				return m instanceof Promise ? m.then((e) => (h && (h.issues = e.issues.length ? Eh(e.issues) : wh), e)) : (h && (h.issues = m.issues.length ? Eh(m.issues) : wh), m);
			};
			e._zod.parse = o, e._zod.run === t && (e._zod.run = o);
		});
	}
};
function Lh() {
	return Ih;
}
function Rh(e, t) {
	let n = e[Ch]?.backEdges;
	return n !== void 0 && Th(t) && n.has(t);
}
//#endregion
//#region ../../../../../../private/tmp/pencil-anime-dependencies/node_modules/zod/v4/locales/en.js
var zh = () => {
	let e = {
		string: {
			unit: "characters",
			verb: "to have"
		},
		file: {
			unit: "bytes",
			verb: "to have"
		},
		array: {
			unit: "items",
			verb: "to have"
		},
		set: {
			unit: "items",
			verb: "to have"
		},
		map: {
			unit: "entries",
			verb: "to have"
		}
	};
	function t(t) {
		return e[t] ?? null;
	}
	let n = {
		regex: "input",
		email: "email address",
		url: "URL",
		emoji: "emoji",
		uuid: "UUID",
		uuidv4: "UUIDv4",
		uuidv6: "UUIDv6",
		nanoid: "nanoid",
		guid: "GUID",
		cuid: "cuid",
		cuid2: "cuid2",
		ulid: "ULID",
		xid: "XID",
		ksuid: "KSUID",
		datetime: "ISO datetime",
		date: "ISO date",
		time: "ISO time",
		duration: "ISO duration",
		ipv4: "IPv4 address",
		ipv6: "IPv6 address",
		mac: "MAC address",
		cidrv4: "IPv4 range",
		cidrv6: "IPv6 range",
		base64: "base64-encoded string",
		base64url: "base64url-encoded string",
		json_string: "JSON string",
		e164: "E.164 number",
		currency_code: "currency code",
		credit_card: "credit card number",
		iban: "IBAN",
		jwt: "JWT",
		template_literal: "input"
	}, r = { nan: "NaN" };
	function i(e, t) {
		return e === "number" && typeof t == "number" && !Number.isFinite(t) ? String(t) : r[e] ?? e;
	}
	return (e) => {
		switch (e.code) {
			case "invalid_type": return `Invalid input: expected ${i(e.expected)}, received ${i(zd(e.input), e.input)}`;
			case "invalid_value": return e.values.length === 1 ? `Invalid input: expected ${gd(e.values[0])}` : `Invalid option: expected one of ${Gu(e.values, "|")}`;
			case "too_big": {
				let n = e.exact ? "exactly " : e.inclusive ? "<=" : "<", r = t(e.origin);
				return r ? `Too big: expected ${e.origin ?? "value"} to have ${n}${e.maximum.toString()} ${r.unit ?? "elements"}` : `Too big: expected ${e.origin ?? "value"} to be ${n}${e.maximum.toString()}`;
			}
			case "too_small": {
				let n = e.exact ? "exactly " : e.inclusive ? ">=" : ">", r = t(e.origin);
				return r ? `Too small: expected ${e.origin} to have ${n}${e.minimum.toString()} ${r.unit}` : `Too small: expected ${e.origin} to be ${n}${e.minimum.toString()}`;
			}
			case "invalid_format": {
				let t = e;
				return t.format === "starts_with" ? `Invalid string: must start with "${t.prefix}"` : t.format === "ends_with" ? `Invalid string: must end with "${t.suffix}"` : t.format === "includes" ? `Invalid string: must include "${t.includes}"` : t.format === "regex" ? `Invalid string: must match pattern ${t.pattern}` : `Invalid ${n[t.format] ?? e.format}`;
			}
			case "not_multiple_of": return `Invalid number: must be a multiple of ${e.divisor}`;
			case "unrecognized_keys": return `Unrecognized key${e.keys.length > 1 ? "s" : ""}: ${Gu(e.keys, ", ")}`;
			case "invalid_key": return `Invalid key in ${e.origin}`;
			case "invalid_union": return e.options && Array.isArray(e.options) && e.options.length > 0 ? `Invalid discriminator value. Expected ${e.options.map((e) => `'${e}'`).join(" | ")}` : e.inclusive === !1 ? "Invalid input: more than one option matched" : "Invalid input";
			case "invalid_element": return `Invalid value in ${e.origin}`;
			default: return "Invalid input";
		}
	};
};
function Bh() {
	return { localeError: zh() };
}
//#endregion
//#region ../../../../../../private/tmp/pencil-anime-dependencies/node_modules/zod/v4/core/registries.js
var Vh, Hh = class {
	constructor() {
		this._map = /* @__PURE__ */ new WeakMap(), this._idmap = /* @__PURE__ */ new Map();
	}
	add(e, ...t) {
		let n = t[0];
		return this._map.set(e, n), n && typeof n == "object" && "id" in n && this._idmap.set(n.id, e), this;
	}
	clear() {
		return this._map = /* @__PURE__ */ new WeakMap(), this._idmap = /* @__PURE__ */ new Map(), this;
	}
	remove(e) {
		let t = this._map.get(e);
		return t && typeof t == "object" && "id" in t && this._idmap.delete(t.id), this._map.delete(e), this;
	}
	get(e) {
		let t = e._zod.parent;
		if (t) {
			let n = { ...this.get(t) ?? {} };
			delete n.id;
			let r = {
				...n,
				...this._map.get(e)
			};
			return Object.keys(r).length ? r : void 0;
		}
		return this._map.get(e);
	}
	has(e) {
		return this._map.has(e);
	}
};
function Uh() {
	return new Hh();
}
(Vh = globalThis).__zod_globalRegistry ?? (Vh.__zod_globalRegistry = Uh());
var Wh = globalThis.__zod_globalRegistry;
//#endregion
//#region ../../../../../../private/tmp/pencil-anime-dependencies/node_modules/zod/v4/core/api.js
function Gh(e) {
	return e.checks &&= [...e.checks], e;
}
// @__NO_SIDE_EFFECTS__
function Kh(e, t) {
	return new e(Gh({
		type: "string",
		...W(t)
	}));
}
// @__NO_SIDE_EFFECTS__
function qh(e, t) {
	return new e({
		type: "string",
		format: "email",
		check: "string_format",
		abort: !1,
		...W(t)
	});
}
// @__NO_SIDE_EFFECTS__
function Jh(e, t) {
	return new e({
		type: "string",
		format: "guid",
		check: "string_format",
		abort: !1,
		...W(t)
	});
}
// @__NO_SIDE_EFFECTS__
function Yh(e, t) {
	return new e({
		type: "string",
		format: "uuid",
		check: "string_format",
		abort: !1,
		...W(t)
	});
}
// @__NO_SIDE_EFFECTS__
function Xh(e, t) {
	return new e({
		type: "string",
		format: "uuid",
		check: "string_format",
		abort: !1,
		version: "v4",
		...W(t)
	});
}
// @__NO_SIDE_EFFECTS__
function Zh(e, t) {
	return new e({
		type: "string",
		format: "uuid",
		check: "string_format",
		abort: !1,
		version: "v6",
		...W(t)
	});
}
// @__NO_SIDE_EFFECTS__
function Qh(e, t) {
	return new e({
		type: "string",
		format: "uuid",
		check: "string_format",
		abort: !1,
		version: "v7",
		...W(t)
	});
}
// @__NO_SIDE_EFFECTS__
function $h(e, t) {
	return new e({
		type: "string",
		format: "url",
		check: "string_format",
		abort: !1,
		...W(t)
	});
}
// @__NO_SIDE_EFFECTS__
function eg(e, t) {
	return new e({
		type: "string",
		format: "emoji",
		check: "string_format",
		abort: !1,
		...W(t)
	});
}
// @__NO_SIDE_EFFECTS__
function tg(e, t) {
	return new e({
		type: "string",
		format: "nanoid",
		check: "string_format",
		abort: !1,
		...W(t)
	});
}
// @__NO_SIDE_EFFECTS__
function ng(e, t) {
	return new e({
		type: "string",
		format: "cuid",
		check: "string_format",
		abort: !1,
		...W(t)
	});
}
// @__NO_SIDE_EFFECTS__
function rg(e, t) {
	return new e({
		type: "string",
		format: "cuid2",
		check: "string_format",
		abort: !1,
		...W(t)
	});
}
// @__NO_SIDE_EFFECTS__
function ig(e, t) {
	return new e({
		type: "string",
		format: "ulid",
		check: "string_format",
		abort: !1,
		...W(t)
	});
}
// @__NO_SIDE_EFFECTS__
function ag(e, t) {
	return new e({
		type: "string",
		format: "xid",
		check: "string_format",
		abort: !1,
		...W(t)
	});
}
// @__NO_SIDE_EFFECTS__
function og(e, t) {
	return new e({
		type: "string",
		format: "ksuid",
		check: "string_format",
		abort: !1,
		...W(t)
	});
}
// @__NO_SIDE_EFFECTS__
function sg(e, t) {
	return new e({
		type: "string",
		format: "ipv4",
		check: "string_format",
		abort: !1,
		...W(t)
	});
}
// @__NO_SIDE_EFFECTS__
function cg(e, t) {
	return new e({
		type: "string",
		format: "ipv6",
		check: "string_format",
		abort: !1,
		...W(t)
	});
}
// @__NO_SIDE_EFFECTS__
function lg(e, t) {
	return new e({
		type: "string",
		format: "cidrv4",
		check: "string_format",
		abort: !1,
		...W(t)
	});
}
// @__NO_SIDE_EFFECTS__
function ug(e, t) {
	return new e({
		type: "string",
		format: "cidrv6",
		check: "string_format",
		abort: !1,
		...W(t)
	});
}
// @__NO_SIDE_EFFECTS__
function dg(e, t) {
	return new e({
		type: "string",
		format: "base64",
		check: "string_format",
		abort: !1,
		...W(t)
	});
}
// @__NO_SIDE_EFFECTS__
function fg(e, t) {
	return new e({
		type: "string",
		format: "base64url",
		check: "string_format",
		abort: !1,
		...W(t)
	});
}
// @__NO_SIDE_EFFECTS__
function pg(e, t) {
	return new e({
		type: "string",
		format: "e164",
		check: "string_format",
		abort: !1,
		...W(t)
	});
}
// @__NO_SIDE_EFFECTS__
function mg(e, t) {
	return new e({
		type: "string",
		format: "jwt",
		check: "string_format",
		abort: !1,
		...W(t)
	});
}
// @__NO_SIDE_EFFECTS__
function hg(e, t) {
	return new e({
		type: "string",
		format: "datetime",
		check: "string_format",
		offset: !1,
		local: !1,
		precision: null,
		...W(t)
	});
}
// @__NO_SIDE_EFFECTS__
function gg(e, t) {
	return new e({
		type: "string",
		format: "date",
		check: "string_format",
		...W(t)
	});
}
// @__NO_SIDE_EFFECTS__
function _g(e, t) {
	return new e({
		type: "string",
		format: "time",
		check: "string_format",
		precision: null,
		...W(t)
	});
}
// @__NO_SIDE_EFFECTS__
function vg(e, t) {
	return new e({
		type: "string",
		format: "duration",
		check: "string_format",
		...W(t)
	});
}
// @__NO_SIDE_EFFECTS__
function yg(e, t) {
	return new e(Gh({
		type: "number",
		checks: [],
		...W(t)
	}));
}
// @__NO_SIDE_EFFECTS__
function bg(e, t) {
	return new e({
		type: "number",
		check: "number_format",
		abort: !1,
		format: "safeint",
		...W(t)
	});
}
// @__NO_SIDE_EFFECTS__
function xg(e, t) {
	return new e({
		type: "boolean",
		...W(t)
	});
}
// @__NO_SIDE_EFFECTS__
function Sg(e, t) {
	return new e({
		type: "null",
		...W(t)
	});
}
// @__NO_SIDE_EFFECTS__
function Cg(e) {
	return new e({ type: "unknown" });
}
// @__NO_SIDE_EFFECTS__
function wg(e, t) {
	return new e({
		type: "never",
		...W(t)
	});
}
// @__NO_SIDE_EFFECTS__
function Tg(e, t) {
	return new xp({
		check: "less_than",
		...W(t),
		value: e,
		inclusive: !1
	});
}
// @__NO_SIDE_EFFECTS__
function Eg(e, t) {
	return new xp({
		check: "less_than",
		...W(t),
		value: e,
		inclusive: !0
	});
}
// @__NO_SIDE_EFFECTS__
function Dg(e, t) {
	return new Sp({
		check: "greater_than",
		...W(t),
		value: e,
		inclusive: !1
	});
}
// @__NO_SIDE_EFFECTS__
function Og(e, t) {
	return new Sp({
		check: "greater_than",
		...W(t),
		value: e,
		inclusive: !0
	});
}
// @__NO_SIDE_EFFECTS__
function kg(e, t) {
	return new Cp({
		check: "multiple_of",
		...W(t),
		value: e
	});
}
// @__NO_SIDE_EFFECTS__
function Ag(e, t) {
	return new Tp({
		check: "max_length",
		...W(t),
		maximum: e
	});
}
// @__NO_SIDE_EFFECTS__
function jg(e, t) {
	return new Ep({
		check: "min_length",
		...W(t),
		minimum: e
	});
}
// @__NO_SIDE_EFFECTS__
function Mg(e, t) {
	return new Dp({
		check: "length_equals",
		...W(t),
		length: e
	});
}
// @__NO_SIDE_EFFECTS__
function Ng(e, t) {
	return new kp({
		check: "string_format",
		format: "regex",
		...W(t),
		pattern: e
	});
}
// @__NO_SIDE_EFFECTS__
function Pg(e) {
	return new Ap({
		check: "string_format",
		format: "lowercase",
		...W(e)
	});
}
// @__NO_SIDE_EFFECTS__
function Fg(e) {
	return new jp({
		check: "string_format",
		format: "uppercase",
		...W(e)
	});
}
// @__NO_SIDE_EFFECTS__
function Ig(e, t) {
	return new Mp({
		check: "string_format",
		format: "includes",
		...W(t),
		includes: e
	});
}
// @__NO_SIDE_EFFECTS__
function Lg(e, t) {
	return new Np({
		check: "string_format",
		format: "starts_with",
		...W(t),
		prefix: e
	});
}
// @__NO_SIDE_EFFECTS__
function Rg(e, t) {
	return new Pp({
		check: "string_format",
		format: "ends_with",
		...W(t),
		suffix: e
	});
}
// @__NO_SIDE_EFFECTS__
function zg(e) {
	return new Fp({
		check: "overwrite",
		tx: e
	});
}
// @__NO_SIDE_EFFECTS__
function Bg(e) {
	return /* @__PURE__ */ zg((t) => t.normalize(e));
}
// @__NO_SIDE_EFFECTS__
function Vg() {
	return /* @__PURE__ */ zg((e) => e.trim());
}
// @__NO_SIDE_EFFECTS__
function Hg() {
	return /* @__PURE__ */ zg((e) => e.toLowerCase());
}
// @__NO_SIDE_EFFECTS__
function Ug() {
	return /* @__PURE__ */ zg((e) => e.toUpperCase());
}
// @__NO_SIDE_EFFECTS__
function Wg() {
	return /* @__PURE__ */ zg((e) => sd(e));
}
// @__NO_SIDE_EFFECTS__
function Gg(e, t, n) {
	return new e({
		type: "array",
		element: t,
		...W(n)
	});
}
// @__NO_SIDE_EFFECTS__
function Kg(e, t, n) {
	return new e({
		type: "custom",
		check: "custom",
		fn: t,
		...W(n)
	});
}
// @__NO_SIDE_EFFECTS__
function qg(e, t) {
	let n = /* @__PURE__ */ Jg((t) => (t.addIssue = (e) => {
		if (typeof e == "string") t.issues.push(Bd(e, t.value, n._zod.def));
		else {
			let r = e;
			r.fatal && (r.continue = !1), r.code ??= "custom", "input" in r || (r.input = t.value), r.inst ??= n, r.continue ??= !n._zod.def.abort, t.issues.push(Bd(r));
		}
	}, e(t.value, t)), t);
	return n;
}
// @__NO_SIDE_EFFECTS__
function Jg(e, t) {
	let n = new vp({
		check: "custom",
		...W(t)
	});
	return n._zod.check = e, n;
}
//#endregion
//#region ../../../../../../private/tmp/pencil-anime-dependencies/node_modules/zod/v4/core/to-json-schema.js
function Yg(e, ...t) {
	for (let n of t) for (let t of Reflect.ownKeys(n)) Object.prototype.propertyIsEnumerable.call(n, t) && Qu(e, t, n[t]);
	return e;
}
function Xg(e) {
	let t = e?.target ?? "draft-2020-12";
	return t === "draft-4" && (t = "draft-04"), t === "draft-7" && (t = "draft-07"), {
		processors: e.processors ?? {},
		metadataRegistry: e?.metadata ?? Wh,
		target: t,
		unrepresentable: e?.unrepresentable ?? "throw",
		override: e?.override ?? (() => {}),
		io: e?.io ?? "output",
		counter: 0,
		seen: /* @__PURE__ */ new Map(),
		sharedDefsExtractedFor: void 0,
		sharedEmitDoneFor: void 0,
		cycles: e?.cycles ?? "ref",
		reused: e?.reused ?? "inline",
		intersections: [],
		deferred: [],
		external: e?.external ?? void 0
	};
}
function Zg(e, t, n, r, i) {
	let a = typeof t.unrepresentable == "function" ? t.unrepresentable({
		zodSchema: e,
		path: r.path,
		message: i
	}) : t.unrepresentable;
	if (a === "any") return !1;
	if (a === void 0 || a === "throw") throw Error(i);
	return Object.assign(n, a), !0;
}
function Qg(e, t, n = {
	path: [],
	schemaPath: []
}) {
	var r;
	let i = e._zod.def, a = t.seen.get(e);
	if (a) return a.count++, n.schemaPath.includes(e) && (a.cycle = n.path), a.schema;
	let o = {
		schema: {},
		count: 1,
		cycle: void 0,
		path: n.path
	};
	t.seen.set(e, o), t.sharedDefsExtractedFor = void 0, t.sharedEmitDoneFor = void 0;
	let s = e._zod.toJSONSchema?.();
	if (s) o.schema = s;
	else {
		let r = {
			...n,
			schemaPath: [...n.schemaPath, e],
			path: n.path
		};
		if (e._zod.processJSONSchema) e._zod.processJSONSchema(t, o.schema, r);
		else {
			let n = o.schema, a = t.processors[i.type];
			if (!a) throw Error(`[toJSONSchema]: Non-representable type encountered: ${i.type}`);
			a(e, t, n, r);
		}
		let a = e._zod.parent;
		a && (o.ref ||= a, Qg(a, t, r), t.seen.get(a).isParent = !0);
	}
	let c = t.metadataRegistry.get(e);
	return c && Yg(o.schema, c), t.io === "input" && c_(e) && (delete o.schema.examples, delete o.schema.default), t.io === "input" && "_prefault" in o.schema && ((r = o.schema).default ?? (r.default = o.schema._prefault)), delete o.schema._prefault, t.seen.get(e).schema;
}
function $g(e) {
	return e.replace(/~/g, "~0").replace(/\//g, "~1");
}
function e_(e, t) {
	let n = e.seen.get(t);
	if (!n) throw Error("Unprocessed schema. This is a bug in Zod.");
	if (e.external && e.sharedDefsExtractedFor === e.external) return;
	let r = /* @__PURE__ */ new Map();
	for (let t of e.seen.entries()) {
		let n = e.metadataRegistry.get(t[0])?.id;
		if (n) {
			let e = r.get(n);
			if (e && e !== t[0]) throw Error(`Duplicate schema id "${n}" detected during JSON Schema conversion. Two different schemas cannot share the same id when converted together.`);
			r.set(n, t[0]);
		}
	}
	let i = (t) => {
		let r = e.target === "draft-2020-12" ? "$defs" : "definitions";
		if (e.external) {
			let n = e.external.registry.get(t[0])?.id, i = e.external.uri ?? ((e) => e);
			if (n) return { ref: i(n) };
			let a = t[1].defId ?? t[1].schema.id ?? `schema${e.counter++}`;
			return t[1].defId = a, {
				defId: a,
				ref: `${i("__shared")}#/${r}/${$g(a)}`
			};
		}
		let i = `#/${r}/`;
		if (t[1] === n && !t[1].schema.id) return { ref: "#" };
		let a = t[1].schema.id ?? `__schema${e.counter++}`;
		return {
			defId: a,
			ref: i + $g(a)
		};
	}, a = (e) => {
		if (e[1].schema.$ref) return;
		let t = e[1], { ref: n, defId: r } = i(e);
		t.def = { ...t.schema }, r && (t.defId = r);
		let a = t.schema;
		for (let e in a) delete a[e];
		a.$ref = n;
	};
	if (e.cycles === "throw") for (let t of e.seen.entries()) {
		let e = t[1];
		if (e.cycle) throw Error(`Cycle detected: #/${e.cycle?.join("/")}/<root>

Set the \`cycles\` parameter to \`"ref"\` to resolve cyclical schemas with defs.`);
	}
	for (let n of e.seen.entries()) {
		let r = n[1];
		if (t === n[0]) {
			a(n);
			continue;
		}
		if (e.external) {
			let r = e.external.registry.get(n[0])?.id;
			if (t !== n[0] && r) {
				a(n);
				continue;
			}
		}
		if (e.metadataRegistry.get(n[0])?.id) {
			a(n);
			continue;
		}
		if (r.cycle) {
			a(n);
			continue;
		}
		r.count > 1 && e.reused === "ref" && a(n);
	}
	e.external && (e.sharedDefsExtractedFor = e.external);
}
function t_(e) {
	let t = e.anyOf;
	if (!Array.isArray(t) || t.length === 0 || e.type !== void 0) return;
	let n = [];
	for (let e of t) {
		if (!e || typeof e != "object") return;
		t_(e);
		let t = Object.keys(e);
		if (t.length !== 1 || t[0] !== "type") return;
		let r = e.type;
		for (let e of Array.isArray(r) ? r : [r]) {
			if (typeof e != "string") return;
			n.includes(e) || n.push(e);
		}
	}
	delete e.anyOf, e.type = n.length === 1 ? n[0] : n;
}
var n_ = new Set([
	"type",
	"properties",
	"required",
	"additionalProperties"
]), r_ = ["oneOf", "anyOf"];
function i_(e) {
	let t = e.additionalProperties;
	return t === void 0 || t === !1 || typeof t != "object" || !t ? null : Object.keys(t).length ? t : null;
}
function a_(e) {
	let t = [];
	for (let n of e) {
		if (typeof n != "object" || n.type !== "object") return null;
		for (let e in n) if (!n_.has(e)) return null;
		t.push(n);
	}
	let n = {}, r = /* @__PURE__ */ new Set();
	for (let e of t) {
		for (let r in e.properties) {
			if (Object.prototype.hasOwnProperty.call(n, r)) continue;
			let e = [];
			for (let n of t) {
				let t = n.properties?.[r] ?? i_(n);
				t != null && (e.some((e) => JSON.stringify(e) === JSON.stringify(t)) || e.push(t));
			}
			Qu(n, r, e.length === 1 ? e[0] : a_(e) ?? { allOf: e });
		}
		for (let t of e.required ?? []) r.add(t);
	}
	let i = {
		type: "object",
		properties: n
	};
	if (r.size && (i.required = [...r]), t.every((e) => e.additionalProperties === !1)) i.additionalProperties = !1;
	else {
		let e = [];
		for (let n of t) {
			let t = i_(n);
			t && !e.some((e) => JSON.stringify(e) === JSON.stringify(t)) && e.push(t);
		}
		e.length === 1 ? i.additionalProperties = e[0] : e.length > 1 && (i.additionalProperties = { allOf: e });
	}
	return i;
}
function o_(e) {
	let t = e.allOf;
	if (!Array.isArray(t) || t.length < 2) return;
	for (let t of n_) if (t in e) return;
	let n = t.filter((e) => r_.some((t) => Array.isArray(e[t]))), r = null;
	if (!n.length) r = a_(t);
	else {
		let e = n[0], i = r_.find((t) => Array.isArray(e[t]));
		if (Object.keys(e).length !== 1) return;
		let a = t.filter((t) => t !== e), o = e[i].map((e) => a_([...a, e]));
		if (o.some((e) => !e)) return;
		r = { [i]: o };
	}
	r && (delete e.allOf, Yg(e, r));
}
function s_(e, t) {
	let n = e.seen.get(t);
	if (!n) throw Error("Unprocessed schema. This is a bug in Zod.");
	let r = (t) => {
		let n = e.seen.get(t);
		if (n.ref === null) return;
		let i = n.def ?? n.schema, a = { ...i }, o = n.ref;
		if (n.ref = null, o) {
			r(o);
			let n = e.seen.get(o), s = n.schema;
			if (s.$ref && (e.target === "draft-07" || e.target === "draft-04" || e.target === "openapi-3.0") ? (i.allOf = i.allOf ?? [], i.allOf.push(s)) : Yg(i, s), Yg(i, a), t._zod.parent === o) for (let e in i) e === "$ref" || e === "allOf" || e in a || delete i[e];
			if (s.$ref && n.def) for (let e in i) e === "$ref" || e === "allOf" || e in n.def && JSON.stringify(i[e]) === JSON.stringify(n.def[e]) && delete i[e];
		}
		let s = t._zod.parent;
		if (s && s !== o) {
			r(s);
			let t = e.seen.get(s);
			if (t?.schema.$ref && (i.$ref = t.schema.$ref, t.def)) for (let e in i) e === "$ref" || e === "allOf" || e in t.def && JSON.stringify(i[e]) === JSON.stringify(t.def[e]) && delete i[e];
		}
		e.override({
			zodSchema: t,
			jsonSchema: i,
			path: n.path ?? []
		});
	};
	if (!e.external || e.sharedEmitDoneFor !== e.external) {
		for (let t of [...e.seen.entries()].reverse()) r(t[0]);
		if (e.target !== "openapi-3.0") for (let t of e.seen.entries()) t_(t[1].def ?? t[1].schema);
		for (let t of e.deferred) t();
		if (e.intersections.length) {
			let t = /* @__PURE__ */ new Map();
			for (let n of e.seen.values()) for (let e of [n.schema, n.def]) {
				let n = e?.allOf;
				if (!Array.isArray(n)) continue;
				let r = t.get(n);
				r ? r.push(e) : t.set(n, [e]);
			}
			for (let n of e.intersections) for (let e of t.get(n) ?? []) o_(e);
		}
	}
	let i = {};
	if (e.target === "draft-2020-12" ? i.$schema = "https://json-schema.org/draft/2020-12/schema" : e.target === "draft-07" ? i.$schema = "http://json-schema.org/draft-07/schema#" : e.target === "draft-04" ? i.$schema = "http://json-schema.org/draft-04/schema#" : e.target, e.external?.uri) {
		let n = e.external.registry.get(t)?.id;
		if (!n) throw Error("Schema is missing an `id` property");
		i.$id = e.external.uri(n);
	}
	Yg(i, n.defId ? n.schema : n.def ?? n.schema);
	let a = e.metadataRegistry.get(t)?.id;
	a !== void 0 && i.id === a && delete i.id;
	let o = e.external?.defs ?? {};
	if (!e.external || e.sharedEmitDoneFor !== e.external) for (let t of e.seen.entries()) {
		let e = t[1];
		e.def && e.defId && (e.def.id === e.defId && delete e.def.id, Qu(o, e.defId, e.def));
	}
	e.external && (e.sharedEmitDoneFor = e.external), e.external || Object.keys(o).length > 0 && (e.target === "draft-2020-12" ? i.$defs = o : i.definitions = o);
	try {
		let n = JSON.parse(JSON.stringify(i));
		return Object.defineProperty(n, "~standard", {
			value: {
				...t["~standard"],
				jsonSchema: {
					input: u_(t, "input", e.processors),
					output: u_(t, "output", e.processors)
				}
			},
			enumerable: !1,
			writable: !1
		}), n;
	} catch {
		throw Error("Error converting schema to JSON.");
	}
}
function c_(e, t) {
	let n = t ?? { seen: /* @__PURE__ */ new Set() };
	if (n.seen.has(e)) return !1;
	n.seen.add(e);
	let r = e._zod.def;
	if (r.type === "transform") return !0;
	if (r.type === "array") return c_(r.element, n);
	if (r.type === "set") return c_(r.valueType, n);
	if (r.type === "lazy") return c_(r.getter(), n);
	if (r.type === "promise" || r.type === "optional" || r.type === "nonoptional" || r.type === "nullable" || r.type === "readonly" || r.type === "default" || r.type === "prefault" || r.type === "catch") return c_(r.innerType, n);
	if (r.type === "intersection") return c_(r.left, n) || c_(r.right, n);
	if (r.type === "record" || r.type === "map") return c_(r.keyType, n) || c_(r.valueType, n);
	if (r.type === "pipe") return e._zod.traits.has("$ZodCodec") ? !0 : c_(r.in, n) || c_(r.out, n);
	if (r.type === "object") {
		for (let e in r.shape) if (c_(r.shape[e], n)) return !0;
		return !1;
	}
	if (r.type === "union") {
		for (let e of r.options) if (c_(e, n)) return !0;
		return !1;
	}
	if (r.type === "tuple") {
		for (let e of r.items) if (c_(e, n)) return !0;
		return !!(r.rest && c_(r.rest, n));
	}
	return !1;
}
var l_ = (e, t = {}) => (n) => {
	let r = Xg({
		...n,
		processors: t
	});
	return Qg(e, r), e_(r, e), s_(r, e);
}, u_ = (e, t, n = {}) => (r) => {
	let { libraryOptions: i, target: a } = r ?? {}, o = Xg({
		...i ?? {},
		target: a,
		io: t,
		processors: n
	});
	return Qg(e, o), e_(o, e), s_(o, e);
}, d_ = (e, t, n) => {
	(e[t] === void 0 || n > e[t]) && (e[t] = n);
}, f_ = (e, t, n) => {
	(e[t] === void 0 || n < e[t]) && (e[t] = n);
}, p_ = (e, t) => {
	d_(e, "minimum", t), f_(e, "maximum", t);
}, m_ = (e, t) => {
	e.multipleOf ??= [], e.multipleOf.includes(t) || e.multipleOf.push(t);
}, h_ = (e, t) => {
	e.patterns ??= /* @__PURE__ */ new Set(), e.patterns.add(t);
}, g_ = (e, t) => {
	e.mime = e.mime ? e.mime.filter((e) => t.includes(e)) : [...t];
}, __ = (e, t) => {
	e.format = t, t.includes("int") && (e.isInt = !0);
}, v_ = (e, t) => d_(e, "minimum", t.minimum), y_ = (e, t) => f_(e, "maximum", t.maximum), b_ = (e) => (t, n) => {
	__(t, n.format);
	let [r, i] = e[n.format];
	d_(t, "minimum", r), f_(t, "maximum", i);
}, x_ = {
	greater_than: (e, t) => d_(e, t.inclusive ? "minimum" : "exclusiveMinimum", t.value),
	less_than: (e, t) => f_(e, t.inclusive ? "maximum" : "exclusiveMaximum", t.value),
	multiple_of: (e, t) => m_(e, t.value),
	number_format: b_(vd),
	bigint_format: b_(yd),
	min_length: v_,
	max_length: y_,
	length_equals: (e, t) => p_(e, t.length),
	min_size: v_,
	max_size: y_,
	size_equals: (e, t) => p_(e, t.size),
	string_format: (e, t) => {
		__(e, t.format), t.pattern && h_(e, t.pattern), (t.format === "base64" || t.format === "base64url") && (e.contentEncoding = t.format), (t.local || t.precision === -1) && (e.laxFormat = !0);
	},
	mime_type: (e, t) => g_(e, t.mime)
};
function S_(e) {
	let t = {}, n = e._zod.def, r = e._zod.traits.has("$ZodCheck") ? [e, ...n.checks ?? []] : n.checks ?? [];
	for (let e of r) x_[e._zod.def.check]?.(t, e._zod.def);
	let i = e._zod.bag;
	i.minimum !== void 0 && d_(t, "minimum", i.minimum), i.exclusiveMinimum !== void 0 && d_(t, "exclusiveMinimum", i.exclusiveMinimum), i.maximum !== void 0 && f_(t, "maximum", i.maximum), i.exclusiveMaximum !== void 0 && f_(t, "exclusiveMaximum", i.exclusiveMaximum), i.multipleOf !== void 0 && m_(t, i.multipleOf), i.format !== void 0 && (t.format ??= i.format, i.format.includes("int") && (t.isInt = !0)), i.mime && g_(t, i.mime);
	for (let e of i.patterns ?? []) h_(t, e);
	return t;
}
var C_ = {
	guid: "uuid",
	url: "uri",
	datetime: "date-time",
	json_string: "json-string",
	regex: ""
}, w_ = new Map([[bm, tp], [Sm, np]]), T_ = (e) => w_.get(e) ?? e, E_ = (e, t, n, r) => {
	let i = n;
	i.type = "string";
	let { minimum: a, maximum: o, format: s, patterns: c, contentEncoding: l, laxFormat: u } = S_(e);
	if (typeof a == "number" && (i.minLength = a), typeof o == "number" && (i.maxLength = o), s && (i.format = C_[s] ?? s, i.format === "" && delete i.format, (s === "time" || u) && delete i.format), l && (i.contentEncoding = l), c && c.size > 0) {
		let e = [...c].map(T_);
		e.length === 1 ? i.pattern = e[0].source : e.length > 1 && (i.allOf = [...e.map((e) => ({
			...t.target === "draft-07" || t.target === "draft-04" || t.target === "openapi-3.0" ? { type: "string" } : {},
			pattern: e.source
		}))]);
	}
}, D_ = (e, t, n, r) => {
	let i = n, { minimum: a, maximum: o, multipleOf: s, exclusiveMaximum: c, exclusiveMinimum: l, isInt: u } = S_(e);
	i.type = u ? "integer" : "number";
	let d = typeof l == "number" && l >= (a ?? -Infinity), f = typeof c == "number" && c <= (o ?? Infinity), p = t.target === "draft-04" || t.target === "openapi-3.0";
	if (d ? p ? (i.minimum = l, i.exclusiveMinimum = !0) : i.exclusiveMinimum = l : typeof a == "number" && (i.minimum = a), f ? p ? (i.maximum = c, i.exclusiveMaximum = !0) : i.exclusiveMaximum = c : typeof o == "number" && (i.maximum = o), s) {
		let n = /* @__PURE__ */ new Set();
		for (let a of s) Number.isFinite(a) && a !== 0 ? n.add(Math.abs(a)) : Zg(e, t, i, r, `A multipleOf divisor of ${a} cannot be represented in JSON Schema`);
		let [a, ...o] = n;
		a !== void 0 && (i.multipleOf = a), o.length && (i.allOf = [...i.allOf ?? [], ...o.map((e) => ({ multipleOf: e }))]);
	}
}, O_ = (e, t, n, r) => {
	n.type = "boolean";
}, k_ = (e, t, n, r) => {
	t.target === "openapi-3.0" ? (n.type = "string", n.nullable = !0, n.enum = [null]) : n.type = "null";
}, A_ = (e, t, n, r) => {
	n.not = {};
}, j_ = (e, t, n, r) => {
	let i = e._zod.def, a = Wu(i.entries);
	if (a.length === 0) {
		n.not = {};
		return;
	}
	a.every((e) => typeof e == "number") && (n.type = "number"), a.every((e) => typeof e == "string") && (n.type = "string"), n.enum = a;
}, M_ = (e, t, n, r) => {
	let i = e._zod.def;
	if (i.values.length === 0) {
		n.not = {};
		return;
	}
	let a = [];
	for (let o of i.values) if (o === void 0) {
		if (Zg(e, t, n, r, "Literal `undefined` cannot be represented in JSON Schema")) return;
	} else if (typeof o == "bigint") {
		if (Zg(e, t, n, r, "BigInt literals cannot be represented in JSON Schema")) return;
		a.push(Number(o));
	} else a.push(o);
	if (a.length !== 0) if (a.length === 1) {
		let e = a[0];
		n.type = e === null ? "null" : typeof e, t.target === "draft-04" || t.target === "openapi-3.0" ? n.enum = [e] : n.const = e;
	} else a.every((e) => typeof e == "number") && (n.type = "number"), a.every((e) => typeof e == "string") && (n.type = "string"), a.every((e) => typeof e == "boolean") && (n.type = "boolean"), a.every((e) => e === null) && (n.type = "null"), n.enum = a;
}, N_ = (e, t, n, r) => {
	Zg(e, t, n, r, "Custom types cannot be represented in JSON Schema");
}, P_ = (e, t, n, r) => {
	Zg(e, t, n, r, "Transforms cannot be represented in JSON Schema");
}, F_ = (e, t, n, r) => {
	let i = n, a = e._zod.def, { minimum: o, maximum: s } = S_(e);
	typeof o == "number" && (i.minItems = o), typeof s == "number" && (i.maxItems = s), i.type = "array", i.items = Qg(a.element, t, {
		...r,
		path: [...r.path, "items"]
	});
};
function I_(e) {
	let t = e._zod.def;
	return t.type === "pipe" && t.in._zod.traits.has("$ZodTransform") ? I_(t.out) : t.type === "catch" ? I_(t.innerType) : e._zod.optin;
}
var L_ = (e, t, n, r) => {
	let i = n, a = e._zod.def, o = a.shape;
	if (Object.getOwnPropertySymbols(o).length && Zg(e, t, i, r, "Symbol keys cannot be represented in JSON Schema")) return;
	i.type = "object", i.properties = {};
	for (let e in o) Qu(i.properties, e, Qg(o[e], t, {
		...r,
		path: [
			...r.path,
			"properties",
			e
		]
	}));
	let s = [];
	for (let e of Object.keys(o)) {
		let n = a.shape[e];
		(t.io === "input" ? I_(n) === void 0 : n._zod.optout === void 0) && s.push(e);
	}
	s.length > 0 && (i.required = s), a.catchall?._zod.def.type === "never" ? i.additionalProperties = !1 : a.catchall ? a.catchall && (i.additionalProperties = Qg(a.catchall, t, {
		...r,
		path: [...r.path, "additionalProperties"]
	})) : t.io === "output" && (i.additionalProperties = !1);
}, R_ = (e, t, n, r) => {
	let i = e._zod.def, a = i.inclusive === !1, o = i.options.map((e, n) => Qg(e, t, {
		...r,
		path: [
			...r.path,
			a ? "oneOf" : "anyOf",
			n
		]
	}));
	a ? n.oneOf = o : n.anyOf = o;
}, z_ = (e, t, n, r) => {
	let i = e._zod.def, a = Qg(i.left, t, {
		...r,
		path: [
			...r.path,
			"allOf",
			0
		]
	}), o = Qg(i.right, t, {
		...r,
		path: [
			...r.path,
			"allOf",
			1
		]
	}), s = (e) => "allOf" in e && Object.keys(e).length === 1, c = [...s(a) ? a.allOf : [a], ...s(o) ? o.allOf : [o]];
	n.allOf = c, t.intersections.push(c);
}, B_ = (e, t, n, r) => {
	let i = n, a = e._zod.def;
	i.type = "array";
	let o = t.target === "draft-2020-12" ? "prefixItems" : "items", s = t.target === "draft-2020-12" || t.target === "openapi-3.0" ? "items" : "additionalItems", c = a.items.map((e, n) => Qg(e, t, {
		...r,
		path: [
			...r.path,
			o,
			n
		]
	})), l = a.rest ? Qg(a.rest, t, {
		...r,
		path: [
			...r.path,
			s,
			...t.target === "openapi-3.0" ? [a.items.length] : []
		]
	}) : null, u = a.items.length;
	for (; u > 0;) {
		let e = a.items[u - 1];
		if (!(t.io === "input" ? I_(e) !== void 0 : e._zod.optout === "optional")) break;
		u--;
	}
	let d = a.items.length, f = !a.rest;
	t.target === "draft-2020-12" ? (i.prefixItems = c, f ? i.items = !1 : l && (i.items = l), u > 0 && (i.minItems = u), f && (i.maxItems = d)) : t.target === "openapi-3.0" ? (i.items = { anyOf: c }, l && i.items.anyOf.push(l), u > 0 && (i.minItems = u), f && (i.maxItems = d)) : (i.items = c, f ? i.additionalItems = !1 : l && (i.additionalItems = l), u > 0 && (i.minItems = u), f && (i.maxItems = d));
	let { minimum: p, maximum: m } = S_(e);
	typeof p == "number" && (i.minItems = p), typeof m == "number" && (i.maxItems = m);
};
function V_(e, t, n) {
	if (t.$ref) {
		if (n.has(t)) return t;
		n.add(t);
		let r = e.get(t)?.def;
		if (!r) return t;
		let i = V_(e, r, n);
		return i === r ? t : i;
	}
	for (let r of ["anyOf", "oneOf"]) {
		let i = t[r];
		if (!Array.isArray(i)) continue;
		let a = i.map((t) => V_(e, t, n));
		a.some((e, t) => e !== i[t]) && (t = {
			...t,
			[r]: a
		});
	}
	let r = Array.isArray(t.type) ? t.type : [t.type], i = !r.includes("string") && r.some((e) => e === "number" || e === "integer"), a = t.enum ?? (t.const === void 0 ? void 0 : [t.const]);
	if (!i && !a?.some((e) => typeof e == "number")) return t;
	let { minimum: o, maximum: s, exclusiveMinimum: c, exclusiveMaximum: l, multipleOf: u, format: d, id: f, ...p } = t;
	return p.enum ? p.enum = p.enum.map((e) => typeof e == "number" ? String(e) : e) : typeof p.const == "number" && (p.const = String(p.const)), i ? (p.type = "string", a || (p.pattern = (r.includes("number") ? pp : fp).source), p) : p;
}
var H_ = /* @__PURE__ */ new WeakMap();
function U_(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of e.seen.values()) n.def && !t.has(n.schema) && t.set(n.schema, n);
	let n = /* @__PURE__ */ new Map();
	for (let r of H_.get(e) ?? []) {
		let i = e.seen.get(r), a = (i?.def ?? i?.schema)?.propertyNames;
		if (!a || a === !0 || n.has(a)) continue;
		let o = V_(t, a, /* @__PURE__ */ new Set());
		o !== a && n.set(a, o);
	}
	if (n.size) for (let t of e.seen.values()) for (let e of [t.schema, t.def]) {
		let t = e && n.get(e.propertyNames);
		t && (e.propertyNames = t);
	}
}
var W_ = (e, t, n, r) => {
	let i = n, a = e._zod.def;
	i.type = "object";
	let o = a.keyType, s = S_(o).patterns;
	if (a.mode === "loose" && s && s.size > 0) {
		let e = Qg(a.valueType, t, {
			...r,
			path: [
				...r.path,
				"patternProperties",
				"*"
			]
		});
		i.patternProperties = {};
		for (let t of s) Qu(i.patternProperties, T_(t).source, e);
	} else {
		if (t.target === "draft-07" || t.target === "draft-2020-12") {
			i.propertyNames = Qg(a.keyType, t, {
				...r,
				path: [...r.path, "propertyNames"]
			});
			let n = H_.get(t);
			n || (n = [], H_.set(t, n), t.deferred.push(() => U_(t))), n.push(e);
		}
		i.additionalProperties = Qg(a.valueType, t, {
			...r,
			path: [...r.path, "additionalProperties"]
		});
	}
	let c = o._zod.values, l = t.io === "input" && I_(a.valueType) !== void 0;
	if (c && !a.partial && !l) {
		let e = [...c].filter((e) => typeof e == "string" || typeof e == "number");
		e.length > 0 && (i.required = e.map(String));
	}
}, G_ = (e, t, n, r) => {
	let i = e._zod.def, a = Qg(i.innerType, t, r), o = t.seen.get(e);
	t.target === "openapi-3.0" ? (o.ref = i.innerType, n.nullable = !0) : n.anyOf = [a, { type: "null" }];
}, K_ = (e, t, n, r) => {
	let i = e._zod.def;
	Qg(i.innerType, t, r);
	let a = t.seen.get(e);
	a.ref = i.innerType;
}, q_ = Symbol();
function J_(e, t, n, r, i) {
	let a = !1, o = JSON.stringify(e, (e, t) => typeof t == "bigint" ? (a = !0, null) : t);
	return a ? (Zg(t, n, r, i, "BigInt defaults cannot be represented in JSON Schema"), q_) : JSON.parse(o);
}
var Y_ = (e, t, n, r) => {
	let i = e._zod.def;
	Qg(i.innerType, t, r);
	let a = t.seen.get(e);
	a.ref = i.innerType;
	let o = J_(i.defaultValue, e, t, n, r);
	o !== q_ && (n.default = o);
}, X_ = (e, t, n, r) => {
	let i = e._zod.def;
	Qg(i.innerType, t, r);
	let a = t.seen.get(e);
	if (a.ref = i.innerType, t.io !== "input") return;
	let o = J_(i.defaultValue, e, t, n, r);
	o !== q_ && (n._prefault = o);
}, Z_ = (e, t, n, r) => {
	let i = e._zod.def;
	Qg(i.innerType, t, r);
	let a = t.seen.get(e);
	a.ref = i.innerType;
	let o;
	try {
		o = i.catchValue(void 0);
	} catch {
		Zg(e, t, n, r, "Dynamic catch values are not supported in JSON Schema");
		return;
	}
	n.default = o;
}, Q_ = (e, t, n, r) => {
	let i = e._zod.def, a = i.in._zod.traits.has("$ZodTransform"), o = t.io === "input" ? a ? i.out : i.in : i.out;
	Qg(o, t, r);
	let s = t.seen.get(e);
	s.ref = o;
}, $_ = (e, t, n, r) => {
	let i = e._zod.def;
	Qg(i.innerType, t, r);
	let a = t.seen.get(e);
	a.ref = i.innerType, n.readOnly = !0;
}, ev = (e, t, n, r) => {
	let i = e._zod.def;
	Qg(i.innerType, t, r);
	let a = t.seen.get(e);
	a.ref = i.innerType;
}, tv = /* @__PURE__ */ new WeakSet([Object.prototype, Error.prototype]);
function nv(e, t, n) {
	Object.defineProperty(e, t, {
		configurable: !0,
		enumerable: !1,
		get() {
			let e = n(this);
			return Object.defineProperty(this, t, {
				value: e,
				configurable: !0,
				writable: !0
			}), e;
		},
		set(e) {
			Object.defineProperty(this, t, {
				value: e,
				configurable: !0,
				writable: !0
			});
		}
	});
}
var rv = /*@__PURE__*/ G("ZodError", (e, t) => {
	hf.init(e, t), e.name = "ZodError";
	let n = Object.getPrototypeOf(e);
	tv.has(n) || (tv.add(n), nv(n, "format", (e) => (t) => vf(e, t)), nv(n, "flatten", (e) => (t) => _f(e, t)), nv(n, "addIssue", (e) => (t) => {
		e.issues.push(t), e.message = JSON.stringify(e.issues, Ku, 2);
	}), nv(n, "addIssues", (e) => (t) => {
		e.issues.push(...t), e.message = JSON.stringify(e.issues, Ku, 2);
	}), Object.defineProperty(n, "isEmpty", {
		configurable: !0,
		enumerable: !1,
		get() {
			return this.issues.length === 0;
		}
	}));
}, void 0, { Parent: Error }), iv = /* @__PURE__ */ bf(rv), av = /* @__PURE__ */ xf(rv), ov = /* @__PURE__ */ Sf(rv), sv = /* @__PURE__ */ wf(rv), cv = /* @__PURE__ */ Af(rv), lv = /* @__PURE__ */ jf(rv), uv = /* @__PURE__ */ Mf(rv), dv = /* @__PURE__ */ Nf(rv), fv = /* @__PURE__ */ Pf(rv), pv = /* @__PURE__ */ Ff(rv), mv = /* @__PURE__ */ If(rv), hv = /* @__PURE__ */ Lf(rv);
//#endregion
//#region ../../../../../../private/tmp/pencil-anime-dependencies/node_modules/zod/v4/classic/schemas.js
function gv() {
	sf.localeError || cf(Bh());
}
function _v() {
	sf.memoizer || cf({ memoizer: Lh() });
}
var vv = /*@__PURE__*/ G("ZodType", (e, t) => (gv(), Rp.init(e, t), e.def = t, e.type = t.type, e), {
	check(...e) {
		let t = this.def;
		return this.clone(ad(t, { checks: [...t.checks ?? [], ...e.map((e) => typeof e == "function" ? { _zod: {
			check: e,
			def: { check: "custom" },
			onattach: []
		} } : e)] }), { parent: !0 });
	},
	with(...e) {
		return this.check(...e);
	},
	clone(e, t) {
		return hd(this, e, t);
	},
	brand() {
		return this;
	},
	register(e, t) {
		return e.add(this, t), this;
	},
	refine(e, t) {
		return this.check(Ly(e, t));
	},
	superRefine(e, t) {
		return this.check(Ry(e, t));
	},
	overwrite(e) {
		return this.check(/* @__PURE__ */ zg(e));
	},
	optional() {
		return yy(this);
	},
	exactOptional() {
		return xy(this);
	},
	nullable() {
		return Cy(this);
	},
	nullish() {
		return yy(Cy(this));
	},
	nonoptional(e) {
		return ky(this, e);
	},
	array() {
		return J(this);
	},
	or(e) {
		return X([this, e]);
	},
	and(e) {
		return ly(this, e);
	},
	transform(e) {
		return Ny(this, _y(e));
	},
	default(e) {
		return Ty(this, e);
	},
	prefault(e) {
		return Dy(this, e);
	},
	catch(e) {
		return jy(this, e);
	},
	pipe(e) {
		return Ny(this, e);
	},
	readonly() {
		return Fy(this);
	},
	describe(e) {
		let t = this.clone();
		return Wh.add(t, { description: e }), t;
	},
	meta(...e) {
		if (e.length === 0) return Wh.get(this);
		let t = this.clone();
		return Wh.add(t, e[0]), t;
	},
	isOptional() {
		return this.safeParse(void 0).success;
	},
	isNullable() {
		return this.safeParse(null).success;
	},
	apply(e, ...t) {
		return t.length === 0 ? e(this) : e(this, ...t);
	},
	get "~standard"() {
		return Ud(this, "~standard", {
			...Vp(this),
			jsonSchema: {
				input: u_(this, "input"),
				output: u_(this, "output")
			}
		});
	},
	set "~standard"(e) {
		Hd(this, "~standard", e);
	},
	parse: function e(t, n) {
		return iv(this, t, n, { callee: e });
	},
	parseAsync: async function e(t, n) {
		return await av(this, t, n, { callee: e });
	},
	safeParse(e, t) {
		return ov(this, e, t);
	},
	async safeParseAsync(e, t) {
		return sv(this, e, t);
	},
	get spa() {
		return this?.safeParseAsync;
	},
	set spa(e) {
		Hd(this, "spa", e);
	},
	validate(e, t) {
		return Df(this, e, t);
	},
	validateAsync(e, t) {
		return kf(this, e, t);
	},
	encode: function e(t, n) {
		return cv(this, t, n, { callee: e });
	},
	decode: function e(t, n) {
		return lv(this, t, n, { callee: e });
	},
	encodeAsync: async function e(t, n) {
		return await uv(this, t, n, { callee: e });
	},
	decodeAsync: async function e(t, n) {
		return await dv(this, t, n, { callee: e });
	},
	safeEncode(e, t) {
		return fv(this, e, t);
	},
	safeDecode(e, t) {
		return pv(this, e, t);
	},
	async safeEncodeAsync(e, t) {
		return mv(this, e, t);
	},
	async safeDecodeAsync(e, t) {
		return hv(this, e, t);
	},
	toJSONSchema(e) {
		return l_(this, {})(e);
	},
	get description() {
		return Wh.get(this)?.description;
	},
	get _def() {
		return this._zod.def;
	}
}), yv = /*@__PURE__*/ G("_ZodString", (e, t) => {
	Hp.init(e, t), vv.init(e, t), e._zod.processJSONSchema = (t, n, r) => E_(e, t, n, r);
}, /*@__PURE__*/ Wd({
	format: (e) => S_(e).format ?? null,
	minLength: (e) => S_(e).minimum ?? null,
	maxLength: (e) => S_(e).maximum ?? null
}, {
	regex(...e) {
		return this.check(/* @__PURE__ */ Ng(...e));
	},
	includes(...e) {
		return this.check(/* @__PURE__ */ Ig(...e));
	},
	startsWith(...e) {
		return this.check(/* @__PURE__ */ Lg(...e));
	},
	endsWith(...e) {
		return this.check(/* @__PURE__ */ Rg(...e));
	},
	min(...e) {
		return this.check(/* @__PURE__ */ jg(...e));
	},
	max(...e) {
		return this.check(/* @__PURE__ */ Ag(...e));
	},
	length(...e) {
		return this.check(/* @__PURE__ */ Mg(...e));
	},
	nonempty(...e) {
		return this.check(/* @__PURE__ */ jg(1, ...e));
	},
	lowercase(e) {
		return this.check(/* @__PURE__ */ Pg(e));
	},
	uppercase(e) {
		return this.check(/* @__PURE__ */ Fg(e));
	},
	trim() {
		return this.check(/* @__PURE__ */ Vg());
	},
	normalize(...e) {
		return this.check(/* @__PURE__ */ Bg(...e));
	},
	toLowerCase() {
		return this.check(/* @__PURE__ */ Hg());
	},
	toUpperCase() {
		return this.check(/* @__PURE__ */ Ug());
	},
	slugify() {
		return this.check(/* @__PURE__ */ Wg());
	}
})), bv = /*@__PURE__*/ G("ZodString", (e, t) => {
	Hp.init(e, t), yv.init(e, t);
}, {
	email(e) {
		return this.check(/* @__PURE__ */ qh(Ev, e));
	},
	url(e) {
		return this.check(/* @__PURE__ */ $h(kv, e));
	},
	jwt(e) {
		return this.check(/* @__PURE__ */ mg(Wv, e));
	},
	emoji(e) {
		return this.check(/* @__PURE__ */ eg(Av, e));
	},
	guid(e) {
		return this.check(/* @__PURE__ */ Jh(Dv, e));
	},
	uuid(e) {
		return this.check(/* @__PURE__ */ Yh(Ov, e));
	},
	uuidv4(e) {
		return this.check(/* @__PURE__ */ Xh(Ov, e));
	},
	uuidv6(e) {
		return this.check(/* @__PURE__ */ Zh(Ov, e));
	},
	uuidv7(e) {
		return this.check(/* @__PURE__ */ Qh(Ov, e));
	},
	nanoid(e) {
		return this.check(/* @__PURE__ */ tg(jv, e));
	},
	cuid(e) {
		return this.check(/* @__PURE__ */ ng(Mv, e));
	},
	cuid2(e) {
		return this.check(/* @__PURE__ */ rg(Nv, e));
	},
	ulid(e) {
		return this.check(/* @__PURE__ */ ig(Pv, e));
	},
	base64(e) {
		return this.check(/* @__PURE__ */ dg(Vv, e));
	},
	base64url(e) {
		return this.check(/* @__PURE__ */ fg(Hv, e));
	},
	xid(e) {
		return this.check(/* @__PURE__ */ ag(Fv, e));
	},
	ksuid(e) {
		return this.check(/* @__PURE__ */ og(Iv, e));
	},
	ipv4(e) {
		return this.check(/* @__PURE__ */ sg(Lv, e));
	},
	ipv6(e) {
		return this.check(/* @__PURE__ */ cg(Rv, e));
	},
	cidrv4(e) {
		return this.check(/* @__PURE__ */ lg(zv, e));
	},
	cidrv6(e) {
		return this.check(/* @__PURE__ */ ug(Bv, e));
	},
	e164(e) {
		return this.check(/* @__PURE__ */ pg(Uv, e));
	},
	datetime(e) {
		return this.check(/* @__PURE__ */ hg(Sv, e));
	},
	date(e) {
		return this.check(/* @__PURE__ */ gg(Cv, e));
	},
	time(e) {
		return this.check(/* @__PURE__ */ _g(wv, e));
	},
	duration(e) {
		return this.check(/* @__PURE__ */ vg(Tv, e));
	}
});
function K(e) {
	return /* @__PURE__ */ Kh(bv, e);
}
var xv = /*@__PURE__*/ G("ZodStringFormat", (e, t) => {
	Up.init(e, t), yv.init(e, t);
}), Sv = /*@__PURE__*/ G("ZodISODateTime", (e, t) => {
	cm.init(e, t), xv.init(e, t);
}), Cv = /*@__PURE__*/ G("ZodISODate", (e, t) => {
	lm.init(e, t), xv.init(e, t);
}), wv = /*@__PURE__*/ G("ZodISOTime", (e, t) => {
	um.init(e, t), xv.init(e, t);
}), Tv = /*@__PURE__*/ G("ZodISODuration", (e, t) => {
	dm.init(e, t), xv.init(e, t);
}), Ev = /*@__PURE__*/ G("ZodEmail", (e, t) => {
	Kp.init(e, t), xv.init(e, t);
}), Dv = /*@__PURE__*/ G("ZodGUID", (e, t) => {
	Wp.init(e, t), xv.init(e, t);
}), Ov = /*@__PURE__*/ G("ZodUUID", (e, t) => {
	Gp.init(e, t), xv.init(e, t);
}), kv = /*@__PURE__*/ G("ZodURL", (e, t) => {
	em.init(e, t), xv.init(e, t);
}), Av = /*@__PURE__*/ G("ZodEmoji", (e, t) => {
	tm.init(e, t), xv.init(e, t);
}), jv = /*@__PURE__*/ G("ZodNanoID", (e, t) => {
	nm.init(e, t), xv.init(e, t);
}), Mv = /*@__PURE__*/ G("ZodCUID", (e, t) => {
	rm.init(e, t), xv.init(e, t);
}), Nv = /*@__PURE__*/ G("ZodCUID2", (e, t) => {
	im.init(e, t), xv.init(e, t);
}), Pv = /*@__PURE__*/ G("ZodULID", (e, t) => {
	am.init(e, t), xv.init(e, t);
}), Fv = /*@__PURE__*/ G("ZodXID", (e, t) => {
	om.init(e, t), xv.init(e, t);
}), Iv = /*@__PURE__*/ G("ZodKSUID", (e, t) => {
	sm.init(e, t), xv.init(e, t);
}), Lv = /*@__PURE__*/ G("ZodIPv4", (e, t) => {
	fm.init(e, t), xv.init(e, t);
}), Rv = /*@__PURE__*/ G("ZodIPv6", (e, t) => {
	hm.init(e, t), xv.init(e, t);
}), zv = /*@__PURE__*/ G("ZodCIDRv4", (e, t) => {
	gm.init(e, t), xv.init(e, t);
}), Bv = /*@__PURE__*/ G("ZodCIDRv6", (e, t) => {
	vm.init(e, t), xv.init(e, t);
}), Vv = /*@__PURE__*/ G("ZodBase64", (e, t) => {
	xm.init(e, t), xv.init(e, t);
}), Hv = /*@__PURE__*/ G("ZodBase64URL", (e, t) => {
	wm.init(e, t), xv.init(e, t);
}), Uv = /*@__PURE__*/ G("ZodE164", (e, t) => {
	Tm.init(e, t), xv.init(e, t);
}), Wv = /*@__PURE__*/ G("ZodJWT", (e, t) => {
	Dm.init(e, t), xv.init(e, t);
}), Gv = /*@__PURE__*/ G("ZodNumber", (e, t) => {
	Om.init(e, t), vv.init(e, t), e._zod.processJSONSchema = (t, n, r) => D_(e, t, n, r), e.isFinite = !0;
}, /*@__PURE__*/ Wd({
	minValue: (e) => {
		let { minimum: t, exclusiveMinimum: n } = S_(e);
		return Math.max(t ?? -Infinity, n ?? -Infinity);
	},
	maxValue: (e) => {
		let { maximum: t, exclusiveMaximum: n } = S_(e);
		return Math.min(t ?? Infinity, n ?? Infinity);
	},
	isInt: (e) => {
		let { isInt: t, multipleOf: n } = S_(e);
		return !!t || !!n?.some(Number.isSafeInteger);
	},
	format: (e) => S_(e).format ?? null
}, {
	gt(e, t) {
		return this.check(/* @__PURE__ */ Dg(e, t));
	},
	gte(e, t) {
		return this.check(/* @__PURE__ */ Og(e, t));
	},
	min(e, t) {
		return this.check(/* @__PURE__ */ Og(e, t));
	},
	lt(e, t) {
		return this.check(/* @__PURE__ */ Tg(e, t));
	},
	lte(e, t) {
		return this.check(/* @__PURE__ */ Eg(e, t));
	},
	max(e, t) {
		return this.check(/* @__PURE__ */ Eg(e, t));
	},
	int(e) {
		return this.check(qv(e));
	},
	safe(e) {
		return this.check(qv(e));
	},
	positive(e) {
		return this.check(/* @__PURE__ */ Dg(0, e));
	},
	nonnegative(e) {
		return this.check(/* @__PURE__ */ Og(0, e));
	},
	negative(e) {
		return this.check(/* @__PURE__ */ Tg(0, e));
	},
	nonpositive(e) {
		return this.check(/* @__PURE__ */ Eg(0, e));
	},
	multipleOf(e, t) {
		return this.check(/* @__PURE__ */ kg(e, t));
	},
	step(e, t) {
		return this.check(/* @__PURE__ */ kg(e, t));
	},
	finite() {
		return this;
	}
}));
function q(e) {
	return /* @__PURE__ */ yg(Gv, e);
}
var Kv = /*@__PURE__*/ G("ZodNumberFormat", (e, t) => {
	km.init(e, t), Gv.init(e, t);
});
function qv(e) {
	return /* @__PURE__ */ bg(Kv, e);
}
var Jv = /*@__PURE__*/ G("ZodBoolean", (e, t) => {
	Am.init(e, t), vv.init(e, t), e._zod.processJSONSchema = (t, n, r) => O_(e, t, n, r);
});
function Yv(e) {
	return /* @__PURE__ */ xg(Jv, e);
}
var Xv = /*@__PURE__*/ G("ZodNull", (e, t) => {
	jm.init(e, t), vv.init(e, t), e._zod.processJSONSchema = (t, n, r) => k_(e, t, n, r);
});
function Zv(e) {
	return /* @__PURE__ */ Sg(Xv, e);
}
var Qv = /*@__PURE__*/ G("ZodUnknown", (e, t) => {
	Mm.init(e, t), vv.init(e, t), e._zod.processJSONSchema = (e, t, n) => void 0;
});
function $v() {
	return /* @__PURE__ */ Cg(Qv);
}
var ey = /*@__PURE__*/ G("ZodNever", (e, t) => {
	Nm.init(e, t), vv.init(e, t), e._zod.processJSONSchema = (t, n, r) => A_(e, t, n, r);
});
function ty(e) {
	return /* @__PURE__ */ wg(ey, e);
}
var ny = /*@__PURE__*/ G("ZodArray", (e, t) => {
	_v(), Lm.init(e, t), vv.init(e, t), e._zod.processJSONSchema = (t, n, r) => F_(e, t, n, r), e.element = t.element;
}, {
	min(e, t) {
		return this.check(/* @__PURE__ */ jg(e, t));
	},
	nonempty(e) {
		return this.check(/* @__PURE__ */ jg(1, e));
	},
	max(e, t) {
		return this.check(/* @__PURE__ */ Ag(e, t));
	},
	length(e, t) {
		return this.check(/* @__PURE__ */ Mg(e, t));
	},
	unwrap() {
		return this.element;
	}
});
function J(e, t) {
	return /* @__PURE__ */ Gg(ny, e, t);
}
var ry = /*@__PURE__*/ G("ZodObject", (e, t) => {
	_v(), Um.init(e, t), vv.init(e, t), e._zod.processJSONSchema = (t, n, r) => L_(e, t, n, r), Zd(e, "shape", (e) => e._zod.def.shape, !1);
}, {
	keyof() {
		return Z(Object.keys(this._zod.def.shape));
	},
	catchall(e) {
		return this.clone(ad(this._zod.def, { catchall: e }));
	},
	passthrough() {
		return this.clone(ad(this._zod.def, { catchall: $v() }));
	},
	loose() {
		return this.clone(ad(this._zod.def, { catchall: $v() }));
	},
	strict() {
		return this.clone(ad(this._zod.def, { catchall: ty() }));
	},
	strip() {
		return this.clone(ad(this._zod.def, { catchall: void 0 }));
	},
	extend(e) {
		return Cd(this, e);
	},
	safeExtend(e) {
		return Td(this, e);
	},
	merge(e) {
		return Ed(this, e);
	},
	pick(e) {
		return bd(this, e);
	},
	omit(e) {
		return Sd(this, e);
	},
	partial(...e) {
		return Dd(vy, this, e[0]);
	},
	exactPartial(...e) {
		return Dd(by, this, e[0], "exactPartial");
	},
	required(...e) {
		return Od(Oy, this, e[0]);
	}
});
function iy(e, t) {
	return new ry({
		type: "object",
		shape: e ?? {},
		...W(t)
	});
}
function Y(e, t) {
	return new ry({
		type: "object",
		shape: e,
		catchall: ty(),
		...W(t)
	});
}
var ay = /*@__PURE__*/ G("ZodUnion", (e, t) => {
	Gm.init(e, t), vv.init(e, t), e._zod.processJSONSchema = (t, n, r) => R_(e, t, n, r), e.options = t.options;
});
function X(e, t) {
	return new ay({
		type: "union",
		options: e,
		...W(t)
	});
}
var oy = /*@__PURE__*/ G("ZodDiscriminatedUnion", (e, t) => {
	ay.init(e, t), qm.init(e, t);
});
function sy(e, t, n) {
	return new oy({
		type: "union",
		options: t,
		discriminator: e,
		...W(n)
	});
}
var cy = /*@__PURE__*/ G("ZodIntersection", (e, t) => {
	Jm.init(e, t), vv.init(e, t), e._zod.processJSONSchema = (t, n, r) => z_(e, t, n, r);
});
function ly(e, t) {
	return new cy({
		type: "intersection",
		left: e,
		right: t
	});
}
var uy = /*@__PURE__*/ G("ZodTuple", (e, t) => {
	_v(), Zm.init(e, t), vv.init(e, t), e._zod.processJSONSchema = (t, n, r) => B_(e, t, n, r);
}, {
	rest(e) {
		return this.clone({
			...this._zod.def,
			rest: e
		});
	},
	partial() {
		let e = this._zod.def;
		if (e.checks?.length) throw Error(".partial() cannot be used on tuple schemas containing refinements");
		return this.clone({
			...e,
			items: e.items.map((e) => new vy({
				type: "optional",
				innerType: e
			}))
		});
	}
});
function dy(e, t, n) {
	let r = t instanceof Rp;
	return new uy({
		type: "tuple",
		items: e,
		rest: r ? t : null,
		...W(r ? n : t)
	});
}
var fy = /*@__PURE__*/ G("ZodRecord", (e, t) => {
	_v(), th.init(e, t), vv.init(e, t), e._zod.processJSONSchema = (t, n, r) => W_(e, t, n, r), e.keyType = t.keyType, e.valueType = t.valueType;
});
function py(e, t, n) {
	return !t || !t._zod ? new fy({
		type: "record",
		keyType: K(),
		valueType: e,
		...W(t)
	}) : new fy({
		type: "record",
		keyType: e,
		valueType: t,
		...W(n)
	});
}
var my = /*@__PURE__*/ G("ZodEnum", (e, t) => {
	nh.init(e, t), vv.init(e, t), e._zod.processJSONSchema = (t, n, r) => j_(e, t, n, r), e.enum = t.entries, e.options = [...e._zod.values];
	let n = new Set(Object.keys(t.entries));
	e.extract = (e, r) => {
		let i = {};
		for (let r of e) if (n.has(r)) i[r] = t.entries[r];
		else throw Error(`Key ${r} not found in enum`);
		return new my({
			...t,
			checks: [],
			...W(r),
			entries: i
		});
	}, e.exclude = (e, r) => {
		let i = { ...t.entries };
		for (let t of e) if (n.has(t)) delete i[t];
		else throw Error(`Key ${t} not found in enum`);
		return new my({
			...t,
			checks: [],
			...W(r),
			entries: i
		});
	};
});
function Z(e, t) {
	return new my({
		type: "enum",
		entries: Array.isArray(e) ? Object.fromEntries(e.map((e) => [e, e])) : e,
		...W(t)
	});
}
var hy = /*@__PURE__*/ G("ZodLiteral", (e, t) => {
	rh.init(e, t), vv.init(e, t), e._zod.processJSONSchema = (t, n, r) => M_(e, t, n, r), e.values = new Set(t.values), Object.defineProperty(e, "value", { get() {
		if (t.values.length > 1) throw Error("This schema contains multiple valid literal values. Use `.values` instead.");
		return t.values[0];
	} });
});
function Q(e, t) {
	return new hy({
		type: "literal",
		values: Array.isArray(e) ? e : [e],
		...W(t)
	});
}
var gy = /*@__PURE__*/ G("ZodTransform", (e, t) => {
	_v(), ih.init(e, t), vv.init(e, t), e._zod.processJSONSchema = (t, n, r) => P_(e, t, n, r), e._zod.parse = (n, r) => {
		if (r.direction === "backward") throw new of(e.constructor.name);
		n.addIssue = (r) => {
			if (typeof r == "string") n.issues.push(Bd(r, n.value, t));
			else {
				let t = r;
				t.fatal && (t.continue = !1), t.code ??= "custom", "input" in t || (t.input = n.value), t.inst ??= e, n.issues.push(Bd(t));
			}
		};
		let i = t.transform(n.value, n);
		return i instanceof Promise ? i.then((e) => (n.value = e, n)) : (n.value = i, n);
	};
});
function _y(e) {
	return new gy({
		type: "transform",
		transform: e
	});
}
var vy = /*@__PURE__*/ G("ZodOptional", (e, t) => {
	oh.init(e, t), vv.init(e, t), e._zod.processJSONSchema = (t, n, r) => ev(e, t, n, r), e.unwrap = () => e._zod.def.innerType;
});
function yy(e) {
	return new vy({
		type: "optional",
		innerType: e
	});
}
var by = /*@__PURE__*/ G("ZodExactOptional", (e, t) => {
	sh.init(e, t), vv.init(e, t), e._zod.processJSONSchema = (t, n, r) => ev(e, t, n, r), e.unwrap = () => e._zod.def.innerType;
});
function xy(e) {
	return new by({
		type: "optional",
		innerType: e
	});
}
var Sy = /*@__PURE__*/ G("ZodNullable", (e, t) => {
	ch.init(e, t), vv.init(e, t), e._zod.processJSONSchema = (t, n, r) => G_(e, t, n, r), e.unwrap = () => e._zod.def.innerType;
});
function Cy(e) {
	return new Sy({
		type: "nullable",
		innerType: e
	});
}
var wy = /*@__PURE__*/ G("ZodDefault", (e, t) => {
	lh.init(e, t), vv.init(e, t), e._zod.processJSONSchema = (t, n, r) => Y_(e, t, n, r), e.unwrap = () => e._zod.def.innerType, e.removeDefault = e.unwrap;
});
function Ty(e, t) {
	return new wy({
		type: "default",
		innerType: e,
		get defaultValue() {
			return typeof t == "function" ? t() : fd(t);
		}
	});
}
var Ey = /*@__PURE__*/ G("ZodPrefault", (e, t) => {
	dh.init(e, t), vv.init(e, t), e._zod.processJSONSchema = (t, n, r) => X_(e, t, n, r), e.unwrap = () => e._zod.def.innerType;
});
function Dy(e, t) {
	return new Ey({
		type: "prefault",
		innerType: e,
		get defaultValue() {
			return typeof t == "function" ? t() : fd(t);
		}
	});
}
var Oy = /*@__PURE__*/ G("ZodNonOptional", (e, t) => {
	fh.init(e, t), vv.init(e, t), e._zod.processJSONSchema = (t, n, r) => K_(e, t, n, r), e.unwrap = () => e._zod.def.innerType;
});
function ky(e, t) {
	return new Oy({
		type: "nonoptional",
		innerType: e,
		...W(t)
	});
}
var Ay = /*@__PURE__*/ G("ZodCatch", (e, t) => {
	hh.init(e, t), vv.init(e, t), e._zod.processJSONSchema = (t, n, r) => Z_(e, t, n, r), e.unwrap = () => e._zod.def.innerType, e.removeCatch = e.unwrap;
});
function jy(e, t) {
	return new Ay({
		type: "catch",
		innerType: e,
		catchValue: typeof t == "function" ? t : $d(t)
	});
}
var My = /*@__PURE__*/ G("ZodPipe", (e, t) => {
	gh.init(e, t), vv.init(e, t), e._zod.processJSONSchema = (t, n, r) => Q_(e, t, n, r), e.in = t.in, e.out = t.out;
});
function Ny(e, t) {
	return new My({
		type: "pipe",
		in: e,
		out: t
	});
}
var Py = /*@__PURE__*/ G("ZodReadonly", (e, t) => {
	vh.init(e, t), vv.init(e, t), e._zod.processJSONSchema = (t, n, r) => $_(e, t, n, r), e.unwrap = () => e._zod.def.innerType;
});
function Fy(e) {
	return new Py({
		type: "readonly",
		innerType: e
	});
}
var Iy = /*@__PURE__*/ G("ZodCustom", (e, t) => {
	bh.init(e, t), vv.init(e, t), e._zod.processJSONSchema = (t, n, r) => N_(e, t, n, r);
});
function Ly(e, t = {}) {
	return /* @__PURE__ */ Kg(Iy, e, t);
}
function Ry(e, t) {
	return /* @__PURE__ */ qg(e, t);
}
//#endregion
//#region ../../../../../../private/tmp/pencil-animestudio-source/packages/core/src/format/particlesSchema.ts
var zy = dy([q(), q()]).describe("[x, y]"), By = X([q(), dy([q(), q()])]), Vy = Y({
	at: q().min(0).describe("Start time in seconds"),
	id: K().optional().describe("A name for this action, for the scene's `checks.expect` to refer to"),
	action: Q("particles"),
	preset: Z(Ho).optional().describe("Start from a preset (dustTrail, sparks, debris, rain, snow, leaves, confetti, smoke, bubbles); every other field overrides it"),
	duration: q().min(0).optional().describe("Seconds it emits (default: to the end of the scene with a rate, 0 for a burst alone); its particles then live out their lifetime"),
	actor: K().optional().describe("Attach the emitter to this actor"),
	anchor: K().optional().describe("Actor anchor (default \"origin\", between the feet; \"body\" = the chest)"),
	prop: K().optional().describe("Attach the emitter to this prop"),
	offset: zy.optional().describe("Offset from the anchor / prop (px; mirrored on an actor facing left)"),
	x: q().optional().describe("Emitter point when not attached (scene x; screen x in screen space)"),
	y: q().optional().describe("Emitter point when not attached (scene y; screen y in screen space)"),
	space: Z(Wo).optional().describe("\"world\": left in the scene where born (default); \"local\": moving with the emitter; \"screen\": fixed to the frame"),
	layer: Z(Go).optional().describe("\"behind\" the actors (just under the attached actor) or \"over\" them"),
	z: q().optional().describe("Explicit draw order (overrides layer)"),
	shape: Z(Vo).optional().describe("circle | streak | drop | flake | leaf | confetti | spark | debris | puff | bubble"),
	emitter: Z(Uo).optional().describe("Where particles are born: \"point\", a horizontal \"line\" `width` long, or an \"area\" `width` × `height`"),
	width: q().min(0).optional().describe("Emitter line length / area width (px)"),
	height: q().min(0).optional().describe("Emitter area height (px)"),
	rate: q().min(0).optional().describe("Particles per second"),
	burst: q().int().min(0).optional().describe("Particles born at once at `at`"),
	max: q().int().positive().max(1e4).optional().describe("Cap on particles alive at once (default 2000, at most 10000): the rate is lowered to keep under it"),
	prewarm: Yv().optional().describe("Start as if already emitting for a whole lifetime (rain already falling)"),
	lifetime: By.optional().describe("Seconds a particle lives: a number or [min, max]"),
	speed: By.optional().describe("Launch speed px/s: a number or [min, max]"),
	direction: q().optional().describe("Launch direction in degrees: 0 = right, 90 = down, -90 = up (mirrored on an actor facing left)"),
	spread: q().min(0).max(360).optional().describe("Launch cone width in degrees (360 = every way)"),
	gravity: X([q(), zy]).optional().describe("Acceleration px/s² (a number pulls down; negative rises)"),
	wind: X([q(), zy]).optional().describe("Air velocity px/s (a number blows sideways)"),
	drag: q().min(0).optional().describe("Linear drag 1/s: particles slow down towards the wind"),
	size: X([q().min(0), J(q().min(0)).min(1)]).optional().describe("Size px (a radius for round shapes); an array = stops over the particle's life"),
	vary: q().min(0).max(1).optional().describe("Random size variation per particle (± share)"),
	opacity: X([q().min(0).max(1), J(q().min(0).max(1)).min(1)]).optional().describe("Opacity; an array = stops over life"),
	color: X([K(), J(K()).min(1)]).optional().describe("Colour; an array = stops over life (hex colours blend)"),
	palette: J(K()).min(1).optional().describe("One colour picked at random per particle (confetti)"),
	ink: K().optional().describe("Outline colour (\"none\": no outline)"),
	inkWidth: q().min(0).optional().describe("Outline width px"),
	rotation: By.optional().describe("Initial rotation in degrees: a number or [min, max]"),
	spin: By.optional().describe("Spin in degrees/s: a number or [min, max]"),
	sway: q().min(0).optional().describe("Side-to-side flutter amplitude px (snow, leaves)"),
	swayRate: q().min(0).optional().describe("Flutter rate Hz"),
	ground: X([
		Yv(),
		q(),
		dy([q(), q()])
	]).optional().describe("Ground plane y (scene y in world space, screen y in screen space); [min, max]: each particle lands at its own depth; true: the emitter's y at birth (or world.ground); false: none"),
	onGround: Z(Ko).optional().describe("At the ground: bounce (default), stop, or die"),
	bounce: q().min(0).max(1).optional().describe("Bounce restitution"),
	friction: q().min(0).max(1).optional().describe("Share of sideways speed kept at each bounce"),
	splash: Yv().optional().describe("A small splash where a particle dies on the ground (rain)"),
	inherit: q().optional().describe("Share of the emitter's velocity given to newborn particles (negative: kicked back)"),
	whenMoving: X([Yv(), q().min(0)]).optional().describe("Only emit while the emitter moves (true = faster than 60 px/s, or a speed in px/s)"),
	scale: q().positive().optional().describe("Scales every length of the preset (sizes, speeds, gravity, emitter)"),
	seed: q().int().optional().describe("Random seed (default: from the action's position in the script)")
}), $ = dy([q(), q()]).describe("[x, y]"), Hy = X([
	Z(e),
	dy([
		q(),
		q(),
		q(),
		q()
	]),
	Y({ spring: Y({
		damping: q().min(.05).max(4).optional().describe("ζ (default 0.5): 1 arrives without overshoot, lower overshoots and bounces, higher creeps in"),
		response: q().min(-3).max(3).optional().describe("r (default 0): 0 eases out of the start, > 1 overshoots at once, < 0 first goes the other way (anticipation)")
	}).describe("A second-order spring settling by the end of the segment") })
]).describe("Easing name, cubic-bezier [x1, y1, x2, y2], or { spring: { damping, response } }. Shapes the segment arriving at this key; \"hold\" instead holds this key's value until the next key (which snaps in), the key itself reached by the default spline"), Uy = X([
	q(),
	K(),
	Yv(),
	Zv(),
	$,
	py(K(), q())
]), Wy = X([
	dy([q(), Uy]),
	dy([
		q(),
		Uy,
		Hy
	]),
	Y({
		t: q(),
		v: Uy,
		ease: Hy.optional()
	})
]).describe("[time, value] | [time, value, ease] | { t, v, ease }"), Gy = py(K(), J(Wy)).describe("Channel path → keyframes sorted by time"), Ky = K().describe("Art id from `art`, or inline SVG markup (a string starting with '<')"), qy = Z(["setup", "bone"]).describe("Coordinate space of the art (default: setup)"), Jy = Y({
	part: K(),
	variant: X([K(), J(K())]),
	and: Y({
		part: K(),
		variant: X([K(), J(K())])
	}).optional().describe("A second switch condition that must hold too")
}).describe("Only show this part while another switch part shows one of these variants"), Yy = Y({
	id: K().min(1),
	parent: K().optional(),
	from: $.optional().describe("Setup form: joint position in setup space"),
	to: $.optional().describe("Setup form: tip position in setup space"),
	x: q().optional().describe("Local form: x in parent space"),
	y: q().optional().describe("Local form: y in parent space"),
	rotation: q().optional().describe("Local form: rotation in degrees relative to parent"),
	length: q().min(0).optional(),
	scaleX: q().optional(),
	scaleY: q().optional(),
	mass: q().positive().optional().describe("Physics mass (default 1)"),
	limits: Y({ rotation: dy([q(), q()]).optional() }).optional(),
	inheritRotation: Yv().optional(),
	inheritScale: Yv().optional()
}).describe("A bone, in setup form (from/to) or local form (x/y/rotation/length)"), Xy = {
	id: K().min(1),
	z: q().optional(),
	opacity: q().min(0).max(1).optional(),
	visible: Yv().optional(),
	visibleWhen: Jy.optional()
}, Zy = {
	fill: K().optional(),
	stroke: K().optional(),
	strokeWidth: q().optional(),
	attrs: py(K(), X([K(), q()])).optional()
}, Qy = Y({
	...Xy,
	type: Q("rigid"),
	bone: K(),
	art: Ky,
	space: qy.optional()
}), $y = Y({
	...Xy,
	type: Q("switch"),
	bone: K(),
	variants: py(K(), Ky).describe("Variant name → art (use '' for an empty variant)"),
	default: K(),
	space: qy.optional(),
	alt: J(Y({
		when: Y({
			part: K(),
			variant: X([K(), J(K())])
		}).describe("While this other switch part shows one of these variants"),
		variants: py(K(), Ky).describe("Variant name → the art drawn instead (variants left out keep their own)")
	})).optional().describe("Other drawings of the variants while another switch part shows a given variant (a hand mirrored in the views it is seen from the other side); the first that holds is used")
}), eb = Y({
	...Xy,
	...Zy,
	type: Q("skinned"),
	path: K().describe("SVG path data in setup space"),
	bones: J(K()).min(1),
	weights: J(J(q())).optional(),
	falloff: q().positive().optional()
}), tb = Y({
	...Xy,
	...Zy,
	type: Q("hose"),
	bones: J(K()).min(1),
	width: X([q(), J(q()).min(1)]),
	cap: Z(["round", "butt"]).optional(),
	smooth: q().min(0).max(1).optional()
}), nb = Y({
	...Xy,
	...Zy,
	type: Q("hull"),
	points: J(Y({
		bone: K(),
		at: $.describe("Setup space"),
		r: q().min(0).describe("Radius around the point")
	})).min(2)
}).describe("A soft shape stretched over points of the skeleton (the rounded convex hull of circles): a skirt over the waist and the knees, a cape, a belly"), rb = Y({
	bone: K().describe("A bone of the rig3d"),
	t: q().optional().describe("Along the 3D bone: 0 = its joint (default), 1 = its tip"),
	at: dy([
		q(),
		q(),
		q()
	]).optional().describe("Offset [x, y, z] in body space (rest pose), turned with the bone")
}), ib = Y({
	from: rb,
	to: rb.optional().describe("The other end of a cone (none: a sphere)"),
	r: X([q().min(0), dy([q().min(0), q().min(0)])]).optional().describe("Radius, or [at from, at to]"),
	box: dy([
		q().positive(),
		q().positive(),
		q().positive()
	]).optional().describe("A box of these half sizes [x, y, z] centred on `from`, turned with its bone"),
	ellipsoid: dy([
		q().positive(),
		q().positive(),
		q().positive()
	]).optional().describe("An ellipsoid of these radii [x, y, z] centred on `from`, turned with its bone"),
	round: q().min(0).optional().describe("Rounding of a box's edges"),
	under: Yv().optional().describe("Drawn under the occluders with `over` wherever they cover it, whatever its depth (a shoulder under its head)")
}).refine((e) => [
	e.to !== void 0 || e.r !== void 0,
	e.box !== void 0,
	e.ellipsoid !== void 0
].filter(Boolean).length <= 1 && (e.round === void 0 || e.box !== void 0), { message: "a solid shape is one of: a cone { from, to, r }, a sphere { from, r }, a box { from, box, round? } or an ellipsoid { from, ellipsoid } (\"to\"/\"r\" do not combine with \"box\"/\"ellipsoid\", \"round\" needs \"box\")" }).describe("A cone between two points of the skeleton (a sphere without `to`), a rounded box or an ellipsoid"), ab = sy("type", [
	Qy,
	$y,
	eb,
	tb,
	nb,
	Y({
		...Xy,
		type: Q("solid"),
		step: q().positive().optional().describe("Grid size of the drawing in character units (default 2)"),
		bodies: J(Y({
			fill: K().optional().describe("No fill: an occluder (hides the bodies behind it, draws nothing)"),
			shade: K().optional().describe("Colour of the side turned away from the light"),
			stroke: K().optional(),
			strokeWidth: q().min(0).optional(),
			blend: q().min(0).optional().describe("Smooth union of the shapes over this distance"),
			seamless: Yv().optional().describe("No outline where it meets an occluder: cloth continuing the drawing under it (a dress's skirt out of the torso)"),
			over: q().min(0).optional().describe("An occluder drawn over the shapes marked `under` by this much (rig units), whatever their depth: a cartoon head over its shoulders; other shapes keep their true depth"),
			join: J(K()).optional().describe("Materials this body flows into: no outline where its surface meets a body (or occluder) sharing one of them at the same depth — a limb growing out of the torso, a thigh out of the hips, with no seam — while one passing in front of the other is still outlined"),
			margin: q().min(0).optional().describe("An occluder: also hides what is behind it this far (rig units) past its edge in the picture (the drawing it stands for is a little larger than its volume: no sliver of a far limb along its outline)"),
			open: J(rb.extend({
				r: q().positive().describe("No outline within this far of the point in the picture (rig units)"),
				on: Y({
					bone: K().describe("A bone of the skeleton (2D)"),
					at: $.describe("A point of its drawing (setup space)")
				}).optional().describe("The opening is centred on this point of a 2D bone's drawing instead (the heel of the hand that goes on from the forearm): it turns with a hand bent at the wrist, the end keeping its line on the outside of the bend")
			})).optional().describe("Where the outline is left open: the end of a limb another drawing goes on from (a hand out of a bare forearm) — closed, it is a line across the wrist wherever the hand is drawn under the arm. Where the body passes more than three times `r` in front of the point, its line stays"),
			shapes: J(ib).min(1)
		})).min(1)
	}).describe("Volumes on the bones of a 2.5D rig (rig3d), drawn each frame from the view: cel shaded, composited per pixel by depth (legs, a lap, a skirt)"),
	Y({
		...Xy,
		...Zy,
		type: Q("morph"),
		bone: K(),
		base: K(),
		shapes: py(K(), K()),
		clip: K().optional().describe("Another morph part whose current shape clips this one (teeth and tongue inside the mouth)"),
		space: qy.optional()
	})
]), ob = Y({
	bone: K(),
	at: $.describe("Setup space"),
	turn: q().min(0).max(1).optional().describe("How much a prop held at this anchor turns with the bone (0 = stays upright, 1 = turns with the hand)")
}), sb = Y({
	bone: K(),
	radius: q().positive()
}).describe("Capsule along the bone (a circle for zero-length bones) that rigid bodies collide with"), cb = Y({
	id: K(),
	bones: J(K()).min(2),
	bend: X([Q(1), Q(-1)]).optional(),
	mix: q().min(0).max(1).optional(),
	zigzag: Yv().optional().describe("A three-bone chain folding as a zigzag (a quadruped's hind leg: thigh, gaskin, cannon): the last bone turns with the first, so the two joints open and close together; `bend` is the side the first joint folds to")
}), lb = q().min(0).max(1), ub = sy("type", [Y({
	type: Q("spring"),
	bones: J(K()).min(1),
	stiffness: lb.optional(),
	damping: lb.optional(),
	gravity: $.optional(),
	inertia: lb.optional(),
	mix: lb.optional()
}), Y({
	type: Q("jiggle"),
	bone: K(),
	stiffness: lb.optional(),
	damping: lb.optional(),
	translate: lb.optional(),
	squash: lb.optional(),
	mix: lb.optional()
})]), db = [
	"A",
	"B",
	"C",
	"D",
	"E",
	"F",
	"G",
	"H",
	"X"
], fb = sy("type", [
	Y({
		type: Q("viseme"),
		part: X([K(), J(K()).min(1)]).describe("Switch part (mouth variants) or morph part (mouth shapes, smooth blending); a list drives several mouths at once (e.g. one per view)"),
		map: py(K(), K()).optional().describe("Viseme → variant name")
	}),
	Y({
		type: Q("aim"),
		targets: J(Y({
			bone: K(),
			weight: q().optional(),
			mode: Z(["rotate", "translate"]).optional(),
			forward: q().optional(),
			maxAngle: q().optional(),
			radius: q().optional()
		})).min(1)
	}),
	Y({
		type: Q("pose"),
		poses: py(K(), py(K(), Uy)),
		override: Yv().optional().describe("Numbers set their channels instead of adding to them (a later control placing points a former one also moved)")
	})
]), pb = sy("type", [
	Y({
		type: Q("blink"),
		id: K(),
		part: K(),
		open: K(),
		closed: K(),
		interval: dy([q().min(0), q().min(0)]).refine(([e, t]) => t >= e, "interval: [min, max] with max ≥ min").optional(),
		duration: q().positive().optional()
	}),
	Y({
		type: Q("breathe"),
		id: K(),
		bone: K(),
		amount: q().optional(),
		period: q().positive().optional()
	}),
	Y({
		type: Q("sway"),
		id: K(),
		bone: K(),
		angle: q().optional(),
		period: q().positive().optional()
	})
]), mb = Y({
	duration: q().positive(),
	loop: Yv().optional(),
	stride: q().min(0).optional().describe("Travel distance per cycle for locomotion clips"),
	clear: Yv().optional().describe("2.5D rigs: the engine keeps this clip's arms clear of the face in the picture (the picture-space face clearance). Off by default: a clip is authored motion, its arms are left where it puts them"),
	stepped: Yv().optional().describe("Pose to pose without in-betweens: every key is held until the next one snaps in (as if each had `ease: \"hold\"`; a key's own ease is ignored). Limited animation, blocking"),
	tracks: Gy
}), hb = {
	id: K().min(1),
	parts: J(K()).min(1).describe("Parts whose drawings it deforms (any type, all their SVG shapes); several deformers on one part apply in document order"),
	bone: K().describe("The bone the deformer's frame follows: its geometry is given in setup space and moves with this bone"),
	mix: lb.optional().describe("How much of the deformation is applied (default 1); channel `deformers.<id>.mix`"),
	subdivide: q().positive().optional().describe("Longest curve segment (setup units) left unsplit before deforming; smaller follows the deformation more closely (default: from the deformer's size)")
}, gb = sy("type", [
	Y({
		...hb,
		type: Q("lattice"),
		box: dy([
			q(),
			q(),
			q().positive(),
			q().positive()
		]).describe("The lattice's rest rectangle [x, y, width, height] in setup space"),
		cols: q().int().min(2).max(8).describe("Control points across (2–8)"),
		rows: q().int().min(2).max(8).describe("Control points down (2–8)"),
		interpolation: Z(["bezier", "linear"]).optional().describe("bezier (default): one smooth Bernstein patch (free-form deformation); linear: bilinear per cell"),
		bind: py(K(), K()).optional().describe("Control point index (row-major: row × cols + col) → a bone it moves with instead of `bone`")
	}),
	Y({
		...hb,
		type: Q("bend"),
		from: $.describe("Start of the bend axis (setup space): points before it do not move"),
		to: $.describe("End of the bend axis: the art along from→to curls into a circular arc; points past it follow the end rigidly"),
		angle: q().optional().describe("Rest bend angle in degrees across the whole axis (default 0; + bends clockwise on screen); channel `deformers.<id>.angle`")
	}),
	Y({
		...hb,
		type: Q("bulge"),
		center: $.describe("Centre (setup space)"),
		radius: q().positive().describe("Radius of influence"),
		amount: q().optional().describe("Rest amount (default 0): > 0 swells, < 0 pinches; kept in (-0.95, 1.2) where it never folds; channel `deformers.<id>.amount`")
	}),
	Y({
		...hb,
		type: Q("squash"),
		from: $.describe("The fixed base of the axis (setup space), e.g. the feet"),
		to: $.describe("The top of the axis, e.g. the top of the head"),
		amount: q().optional().describe("Rest amount (default 0): the art is stretched ×(1+amount) along the axis and ×1/(1+amount) across (volume kept); < 0 squashes; channel `deformers.<id>.amount`"),
		taper: q().optional().describe("Rest taper (default 0): the width grows by this fraction from base to top (< 0 narrows the top); channel `deformers.<id>.taper`")
	}),
	Y({
		...hb,
		type: Q("curve"),
		points: J(Y({
			at: $.describe("Rest position (setup space)"),
			bone: K().optional().describe("A bone this point moves with (default: the deformer's bone)")
		})).min(2).describe("The spine: a smooth curve through these points; the art follows it as it moves (offsets per point: channels `deformers.<id>.points.<i>.x|y`)")
	})
]).describe("A deformer bending the drawings of whole parts: a free-form lattice, a bend, a bulge/pinch, a squash/taper or a curve along a spline"), _b = Y({
	driver: K().describe("What drives it: a character channel (bones.<id>.rotation, controls.<id> with a number, parts.<id>.morph.<shape>, deformers.<id>.<channel>) or the weight of a pose of a pose control (controls.<id>.<pose>)"),
	target: K().describe("The numeric channel it adds to: bones.<id>.<prop>, parts.<id>.morph.<shape>, deformers.<id>.<channel>, ik.<id>.x|y"),
	map: J(Wy).min(1).describe("The curve from the driver's value to the amount added: keys [input, output] or [input, output, ease] (smooth between keys like a track, held past the ends)")
}).describe("A driven key (smart-bone style): the driver's value, mapped through a curve, is added to the target after the pose is solved"), vb = Y({
	$schema: K().optional(),
	format: Q("toon"),
	version: Q(1),
	name: K(),
	meta: py(K(), $v()).optional(),
	palette: py(K(), K()).optional(),
	defs: K().optional(),
	art: py(K(), K()).optional(),
	skeleton: J(Yy).min(1),
	parts: J(ab),
	anchors: py(K(), ob).optional(),
	ik: J(cb).optional(),
	physics: J(ub).optional(),
	colliders: J(sb).optional(),
	controls: py(K(), fb).optional(),
	behaviors: J(pb).optional(),
	clips: py(K(), mb).optional(),
	deformers: J(gb).optional().describe("Deformers bending the drawings of whole parts (lattice, bend, bulge, squash, curve)"),
	drivers: J(_b).optional().describe("Driven keys: a driver channel mapped through a curve onto a target channel (correctives), applied in order"),
	rig3d: Y({
		bones: py(K(), Y({
			from: dy([
				q(),
				q(),
				q()
			]),
			to: dy([
				q(),
				q(),
				q()
			])
		})).describe("Bones posed in 3D: rest joint and tip in body space (the front view: x right, y down, z towards the viewer)"),
		views: py(K(), q()).describe("Each view of the `view` control → the yaw (degrees) its drawings were made at"),
		pitch: q().optional().describe("How far above the drawings are seen from (degrees, default 0)"),
		chains: J(Y({
			bones: J(K()),
			parts: J(K()),
			limb: Yv().optional().describe("false: not a limb — the bones only rank the parts by depth (no foreshortening, no face clearance): a far arm's drawing ranked by its upper arm"),
			tip: Yv().optional().describe("Ranked by the depth of the last bone's tip (a hand), not the bones' middles"),
			margin: q().min(0).optional().describe("How much nearer or farther than the body to move (default 25)"),
			behind: K().optional().describe("A solid part: drawn behind the body when the last bone's tip is hidden by that solid's occluders (a hand behind the hips)")
		})).optional().describe("Limbs drawn in front of or behind the body by their depth"),
		front: K().optional().describe("Part before which a limb nearer than the body is drawn"),
		back: K().optional().describe("Part after which a limb farther than the body is drawn"),
		body: J(K()).optional().describe("Bones whose depth is the body's (default body, neck)"),
		foreshorten: J(K()).optional().describe("Bones drawn as a volume (not limbs) whose drawing still shortens along the bone as the projection shortens it — a torso leaning towards the viewer — never widening: what hangs from it (the shoulders, the neck) stays on the drawing"),
		keepOut: J(Y({
			bone: K(),
			at: dy([
				q(),
				q(),
				q()
			]),
			radii: dy([
				q().positive(),
				q().positive(),
				q().positive()
			])
		})).optional().describe("Ellipsoids on bones (offset from the joint, body space; radii) a reached hand never goes into: the torso, the head"),
		torso: J(Y({
			bone: K(),
			at: dy([
				q(),
				q(),
				q()
			]),
			radii: dy([
				q().positive(),
				q().positive(),
				q().positive()
			])
		})).optional().describe("The torso as drawn (ellipsoids on bones, like keepOut) for the torso clearance: a far arm never lies along its outline in the picture"),
		torsoGap: q().positive().optional().describe("The torso clearance: an arm's half width (rig units)"),
		points: py(K(), Y({
			bone: K(),
			at: dy([
				q(),
				q(),
				q()
			]).describe("Offset from the bone's rest joint, body space")
		})).optional().describe("Named points on the 3D bones (the mouth, the chest): where the director's 3D reaches go")
	}).optional().describe("A 2.5D rig: its bones posed in 3D (rotations about the body's sideways axis, plus `turn` and `spread`) and projected for the current view each frame")
}), yb = {
	x: q().optional(),
	y: q().optional(),
	rotation: q().optional(),
	scale: X([q(), $]).optional(),
	z: q().optional(),
	parallax: q().optional(),
	opacity: q().min(0).max(1).optional()
}, bb = Y({
	type: Z([
		"dynamic",
		"static",
		"kinematic"
	]),
	shape: X([Y({ circle: q().positive() }), Y({ box: $ })]),
	restitution: q().optional(),
	friction: q().optional(),
	density: q().optional(),
	velocity: $.optional(),
	angularVelocity: q().optional()
}), xb = (e) => X([K().describe(`${e}, in scene space`), Y({
	art: K().describe(`${e} (SVG markup)`),
	space: Z(Oi).optional().describe("\"scene\" (default: scene coordinates, moved by the camera with the item's parallax — a window in the set), \"screen\" (fixed to the frame — an inset), \"local\" (the item's own art coordinates: moves with it)")
})]), Sb = {
	blend: Z(Di).optional().describe("Blend mode (CSS mix-blend-mode) with what is drawn under it: multiply for a shadow plate, screen for light"),
	filter: Y({
		blur: q().min(0).optional().describe("Gaussian blur, px (in the item's own units: it scales with the item and the camera) — a blurred background plate"),
		glow: X([q().positive(), Y({
			radius: q().min(0).optional().describe("px (default 12)"),
			color: K().optional().describe("Halo colour (default #fff6b0)"),
			strength: q().min(0).max(1).optional().describe("Halo opacity 0..1 (default 0.9)")
		})]).optional().describe("A soft halo around the drawing (a number: its radius, px) — a beam, a magic glow"),
		brightness: q().min(0).optional().describe("Brightness factor (1 = as drawn)"),
		saturate: q().min(0).optional().describe("Saturation factor (1 = as drawn, 0 = grey)")
	}).optional().describe("Filter presets, applied to the item's drawing"),
	clip: xb("Shapes (path, rect, circle, ellipse, polygon) outside which the item is not drawn").optional().describe("Clip: only the part of the item inside these shapes is drawn (a character seen through a window, an inset)"),
	mask: xb("A luminance mask: white shows the item, black hides it, greys and gradients fade it").optional().describe("Mask: like clip, with soft edges (gradients)")
}, Cb = Y({
	id: K(),
	art: K(),
	tile: Y({
		x: q().positive().optional().describe("Repeat the art every this many art px horizontally (draw one period from x = 0)"),
		y: q().positive().optional().describe("Repeat the art every this many art px vertically (draw one period from y = 0)")
	}).optional().describe("Tile the art endlessly along x and/or y, over whatever part the frame shows (a looping pan background)"),
	scroll: X([q(), $]).optional().describe("Scroll speed of the art, art px per second (a number: along x): it slides by itself (hold-and-slide; with `tile`, an endless run-cycle background). Change it with the `scroll` action"),
	...Sb,
	...yb
}), wb = Y({
	id: K(),
	path: K().describe("SVG path of the walkable top edge in scene space, drawn left to right")
}).describe("A ground line: actors/props with `ground` stand on it; rigid bodies collide with it"), Tb = Y({
	surface: K(),
	offset: q().optional().describe("How far the feet sink into the surface (px, default 0)"),
	feet: J(K()).optional().describe("IK chain ids of the feet, adapted to the slope")
}).describe("Stand on a surface: y follows the ground at the current x"), Eb = K().describe("CSS color; hex colors (#rgb / #rrggbb) interpolate smoothly when animated"), Db = Z([
	"normal",
	"multiply",
	"screen",
	"overlay",
	"soft-light",
	"color",
	"color-dodge"
]), Ob = Y({
	id: K(),
	type: Z(["point", "directional"]),
	x: q().optional().describe("point: scene x"),
	y: q().optional().describe("point: scene y"),
	angle: q().optional().describe("directional: direction the light travels, degrees (90 = from above)"),
	color: Eb.optional(),
	intensity: q().min(0).optional(),
	radius: q().positive().optional().describe("point: reach of the light in px"),
	glow: q().min(0).optional().describe("point: strength of the visible additive glow (0 = invisible light)"),
	parallax: q().optional(),
	flicker: Y({
		amount: q().min(0).max(1).describe("How much of the intensity it loses at most"),
		speed: q().positive().optional().describe("Changes per second (default 6)")
	}).optional().describe("A light that flickers by itself (a TV on, a candle, a fire): deterministic, by time")
}).describe("A light. Point lights glow and open the ambient darkness; the key light shades characters"), kb = Y({
	ambient: Y({
		color: Eb.optional(),
		opacity: q().min(0).max(1).optional()
	}).optional().describe("Darkness laid over the whole scene (multiply); point lights cut through it"),
	lights: J(Ob).optional(),
	shading: Y({
		light: K().optional().describe("Key light id (default: first light)"),
		color: Eb.optional(),
		opacity: q().min(0).max(1).optional(),
		rim: Eb.optional(),
		rimOpacity: q().min(0).max(1).optional(),
		offset: q().min(0).optional().describe("Size of the shadow/rim crescents in scene px"),
		inset: q().min(0).optional().describe("Keep shading this many scene px inside the silhouette edge, so outlines stay crisp (default 3.5)"),
		crowd: q().int().min(1).optional().describe("With more lit actors than this on screen, only the shadow crescent is drawn (no rim light): half the cost in crowd shots"),
		minHeight: q().min(0).optional().describe("Actors shorter than this on screen (px) get no shading (default 90: too small to see it)")
	}).optional().describe("Automatic cel shading on actors: shadow on the side away from the key light, rim light on the lit side"),
	grade: Y({
		color: Eb.optional(),
		opacity: q().min(0).max(1).optional(),
		blend: Db.optional()
	}).optional().describe("Full-frame color grading"),
	vignette: Y({
		color: Eb.optional(),
		opacity: q().min(0).max(1).optional()
	}).optional()
}).describe("Scene lighting: lights, ambient darkness, character cel shading, grading and vignette"), Ab = X([Yv(), q().int().min(1).max(4)]), jb = Y({
	twos: Ab.optional().describe("Frames per drawing of the characters: `true` = 2 (classic \"on twos\"), a number 1..4 (1 = on ones, default)"),
	holds: q().min(0).max(1).optional().describe("Moving holds 0..1 (default 0): a held pose never stands still, every actor drifts subtly"),
	smear: q().min(0).max(1).optional().describe("Smears 0..1 (default 0: off): a fast move is drawn stretched along its path (the whole actor, a swinging limb, a held or flying prop) instead of blurred"),
	arcs: q().min(0).max(1).optional().describe("Arcs 0..1 (default 0: off): a hand or foot blending to or from a `reach` travels along an arc (bulging away from the chain's root, up to 0.3 × the distance at 1) instead of a straight line"),
	boil: q().min(0).max(1).optional().describe("Line boil 0..1 (default 0: off): the outlines of every actor and prop wobble slightly, redrawn every two frames (or with each drawing on twos/threes), up to ~2.4 px on screen at 1; layers stay still")
}).describe("Cartoon timing: characters on twos (the camera, layers and free props stay smooth), moving holds, smears, arcs and line boil"), Mb = Y({
	id: K(),
	character: K(),
	shading: Yv().optional().describe("Receive automatic cel shading from scene lighting (default true)"),
	ground: Tb.optional(),
	flip: Yv().optional(),
	palette: py(K(), K()).optional(),
	seed: X([q(), K()]).optional(),
	twos: Ab.optional().describe("Frames per drawing for this actor, overriding the scene's `animation.twos` (`false` / 1 = smooth: a clock, a car)"),
	footLock: Yv().optional().describe("Hold planted feet where they were put down (default true): a foot flat on the floor under a standing body does not slide while the clip and the actor's travel disagree. `false`: the clip's feet as they are"),
	holds: q().min(0).max(1).optional().describe("Moving-hold drift for this actor, overriding the scene's `animation.holds` (0: a clock, a parked car, furniture)"),
	...Sb,
	...yb
}), Nb = Y({
	point: $.optional().describe("Where it is tied on this prop (its art's coordinates, default the origin)"),
	to: X([
		$.describe("A scene point (a phone box)"),
		Y({
			actor: K(),
			anchor: K()
		}),
		Y({
			prop: K(),
			point: $.optional()
		}),
		Q("up").describe("Straight up out of the picture (a prop hanging on a string)")
	]).describe("The other end"),
	length: q().positive().optional().describe("Rest length (scene px): shorter than the distance it stretches (coils open up), longer it sags"),
	coils: q().min(0).optional().describe("Loops of a coiled cord (a phone's); 0 = a plain string (default)"),
	radius: q().min(0).optional().describe("Coil radius (default 7)"),
	width: q().positive().optional().describe("Line width (default 3)"),
	color: K().optional(),
	cut: q().min(0).optional().describe("Time (s) it snaps: the far part springs back to `to`, the prop is let go"),
	z: q().optional().describe("Depth (default just behind the prop, or behind whoever holds it)")
}).describe("A cord or string from the prop to a point, an actor's anchor, another prop or up out of the picture, drawn every frame"), Pb = Y({
	id: K(),
	art: K(),
	back: K().optional().describe("The prop's other side (a phone's case behind its screen), drawn as seen from behind: shown instead of `art` while a grab's `fit` with `face` turns the front (`art`) away from the camera"),
	body: bb.optional(),
	ground: Tb.optional(),
	cord: Nb.optional(),
	...Sb,
	...yb
}), Fb = Y({
	start: q(),
	end: q(),
	value: Z(db)
});
iy({ mouthCues: J(Fb) });
var Ib = Y({
	point: $.optional().describe("The prop's handle, in its art's coordinates, placed on the holding anchor (default the art's origin)"),
	length: q().positive().optional().describe("Distance from the handle to the centre of mass, in the prop's art px (scaled with the prop): the longer, the slower the swing (default: half the art's extent below the handle)"),
	damping: q().min(0).max(1).optional().describe("0..1, mapped to a damping ratio of 0.04–1 (default 0.25: a loose swing that settles in about 2 s; 1: critically damped, it lags and comes back without overshooting)"),
	limit: q().positive().max(180).optional().describe("Largest swing either side of the vertical, in degrees: a soft stop (default 70)"),
	gravity: q().min(0).optional().describe("px/s² pulling the prop down (default the scene's `world.gravity` y, else 1800)")
}).describe("Hang the prop from the hand by its handle: it swings like a pendulum with the holder's walk and settles hanging straight down (draw it hanging at rest). Not with `fit`; the anchor's `turn` is ignored"), Lb = {
	at: q().min(0).describe("Start time in seconds"),
	id: K().optional().describe("A name for this action, for the scene's `checks.expect` to refer to (its time span) — any action may have one; ids are unique in a scene")
}, Rb = { actor: K() }, zb = sy("action", [
	Y({
		...Lb,
		...Rb,
		action: Q("play"),
		clip: K(),
		duration: q().positive().optional(),
		loop: Yv().optional(),
		speed: q().positive().optional(),
		from: q().min(0).optional().describe("Seconds into the clip it starts at (default 0). A clip played once from its end is on its last pose from the first frame for as long as `duration` holds it: a door that is open when the scene starts"),
		fadeIn: q().min(0).optional(),
		fadeOut: q().min(0).optional(),
		layer: q().optional(),
		blend: Z(["override", "additive"]).optional(),
		weight: q().min(0).max(1).optional()
	}),
	Y({
		...Lb,
		...Rb,
		action: Q("set"),
		channel: K(),
		value: Uy,
		duration: q().min(0).optional(),
		ease: Hy.optional()
	}),
	Y({
		...Lb,
		...Rb,
		action: Q("pose"),
		control: K(),
		value: X([
			K(),
			Zv(),
			py(K(), q())
		]),
		duration: q().min(0).optional(),
		ease: Hy.optional()
	}),
	Y({
		...Lb,
		...Rb,
		action: Q("walkTo"),
		x: q(),
		y: q().optional(),
		duration: q().positive().optional(),
		speed: q().positive().optional(),
		clip: K().optional(),
		ease: Hy.optional()
	}),
	Y({
		...Lb,
		...Rb,
		action: Q("face"),
		direction: Z(["left", "right"])
	}),
	Y({
		...Lb,
		...Rb,
		action: Q("fall"),
		side: Z(["back", "front"]).optional().describe("\"back\" (default): lands on the back, face up; \"front\": face down"),
		duration: q().positive().optional().describe("Seconds from the hit until the hips touch the ground (default 0.85 thrown, 0.45 tripping in place); the shoulders slap down, the bounce and the settle take about 0.6 s more"),
		distance: q().min(0).optional().describe("How much farther the hips land than a plain fall's, in scene px, along the throw (default 0.5 × the standing height when thrown `from` someone — the hips land about 0.9 × the height away —, else 0: tripping in place)"),
		from: K().optional().describe("An actor the body is thrown away from (the one who hit it): sets the way it travels (default: backwards for a fall on the back, forwards face down)"),
		height: q().min(0).optional().describe("How high the falling body rises over its standing height before dropping, in scene px (default 0.15 × the standing height when thrown, else 0)"),
		spin: Yv().optional().describe("A full turn in the air before landing (a cartoon gag; default false)"),
		clip: X([K(), Zv()]).optional().describe("Clip of the limbs in the air, played once at the speed that ends it as the hips touch down, its last pose held (default \"knocked\" when the rig has it and the fall is on the back); null for none"),
		pose: X([K(), Zv()]).optional().describe("Clip of the body lying, from the moment the hips touch down until `getUp`: played once and held (a loop keeps looping); it should start where `clip` ends (default \"down\" when the rig has it and the fall is on the back); null for none"),
		squash: Yv().optional().describe("Squash flat on landing and stretch on the bounce (default true)")
	}),
	Y({
		...Lb,
		...Rb,
		action: Q("getUp"),
		duration: q().positive().optional().describe("Seconds from lying to standing (default 1.2): the first half sits up about the hips into a crouch, the second stands"),
		clip: X([K(), Zv()]).optional().describe("Clip of the limbs getting up, played over `duration` (default \"rise\" when the rig has it); null for none: the lying pose just lets go")
	}),
	Y({
		...Lb,
		...Rb,
		action: Q("mount"),
		on: X([K(), Zv()]).describe("Actor to ride (a bicycle, a horse…): this actor follows its anchor, rotation and facing; null gets off"),
		anchor: K().optional().describe("Anchor of the ridden actor that carries this one (default \"seat\")"),
		point: $.optional().describe("Point of this actor (character space, e.g. the hip joint) placed on the anchor (default the origin)"),
		duration: q().min(0).optional().describe("Blend from the previous placement (default 0.3 s)"),
		behind: J(K()).optional().describe("Parts of this actor drawn just behind the ridden actor (e.g. the far leg behind a bicycle's frame)"),
		facing: Z(["ridden", "own"]).optional().describe("\"ridden\" (default): face the way the ridden actor faces (a horse turning round); \"own\": keep this actor's own facing (seated on furniture drawn turned, facing the way the seat is turned)")
	}),
	Y({
		...Lb,
		...Rb,
		action: Q("reach"),
		chain: K().describe("IK chain id (e.g. footF, handF)"),
		target: X([
			Y({
				actor: K(),
				anchor: K()
			}),
			Y({
				prop: K(),
				point: $,
				from: q().optional().describe("Where the forearm comes from at that point, degrees in the reaching actor's frame (0 = forward, 90 = from below): the elbow goes there, the upper arm foreshortened if needed")
			}),
			$,
			Zv()
		]).describe("Anchor of another actor (followed every frame: pedals, handlebar), a point of a prop (its grip, even one fitted to this actor's own body), a scene point, or null to let go"),
		duration: q().min(0).optional().describe("Blend in/out (default 0.3 s)")
	}),
	Y({
		...Lb,
		...Rb,
		action: Q("lookAt"),
		target: X([
			K(),
			$,
			Zv()
		]),
		control: K().optional()
	}),
	Y({
		...Lb,
		...Rb,
		action: Q("say"),
		audio: K().optional(),
		lipsync: K().optional(),
		cues: J(Fb).optional(),
		text: K().optional(),
		duration: q().positive().optional(),
		control: K().optional(),
		volume: q().optional(),
		bubble: X([Yv(), Z(bo)]).optional().describe("Show `text` in a speech balloon over the speaker while the line lasts (`true` = say; or a look: say | think | shout): a `speech` fx from `at` to the line's end + 0.5 s")
	}),
	Y({
		...Lb,
		...Rb,
		action: Q("grab"),
		prop: K(),
		anchor: K(),
		also: J(K()).optional().describe("Other anchors whose hands hold it too (a two-handed hold: a phone in both thumbs, a tray): their hands close on it and are drawn over it like the holding hand's (under it when on its far side in a two-handed carry)"),
		fit: J(X([
			Y({
				point: $.describe("A point of the prop's art"),
				anchor: K().describe("An anchor of the actor")
			}),
			Y({
				point: $,
				angle: q().describe("Second point only: the direction from the first point to this one, in degrees in the actor's frame (0 = forward, -90 = up), turning with the first anchor's bone"),
				fixed: Yv().optional().describe("Keep the direction in the actor's frame, not turning with the bone (a cigarette held upright between the fingers)")
			}),
			Y({
				point: $,
				dir: dy([
					q(),
					q(),
					q()
				]).describe("Second point only (2.5D rigs): the direction from the first point to this one in body space (x right, y down, z towards the viewer seen from the front), projected for the view every frame — the prop turns and foreshortens (along its x axis) as the body or head turns"),
				view: K().optional().describe("The pose control whose view the direction is seen in (default `view`; `head` for something on a head turned on its own)"),
				fixed: Yv().optional().describe("Keep the direction in the body's frame, not turning with the first anchor's bone (a phone held upright in front of the face, however the wrist bends)"),
				face: dy([
					q(),
					q(),
					q()
				]).optional().describe("A flat prop (a phone, a book, a card): the direction its front (`art`, the screen) faces, body space like `dir` (towards the eyes for a phone being looked at). Seen from the current view, it is foreshortened across its axis by how squarely the front faces the camera (never thinner than its edge) and shows its `back` art while the front faces away; the holding hand wraps over the back and stays behind the front")
			})
		])).min(1).max(2).optional().describe("Fit the prop to the body: its first point on the first anchor, turned so its second point points at the second anchor (a phone: ear on the ear, mouthpiece towards the mouth) or in a direction (`angle`: a bottle's bottom up and forward); one point keeps the prop turning with that anchor's bone"),
		hang: Ib.optional()
	}).refine((e) => !(e.fit && e.hang), {
		message: "a grab cannot both `fit` the prop to the body and `hang` it from the hand",
		path: ["hang"]
	}),
	Y({
		...Lb,
		...Rb,
		action: Q("release"),
		prop: K(),
		velocity: $.optional(),
		keep: Yv().optional().describe("A prop without a body stays where it was let go (put down on a table, left on a shelf) instead of going back to its tracks — until it is grabbed again")
	}),
	Y({
		...Lb,
		action: Q("put"),
		prop: K(),
		on: K().nullable().describe("Another prop this one rests on from now (things on a tray, in a box: carried with it, keeping where they sit on it), or null to leave it where it is")
	}),
	Y({
		...Lb,
		action: Q("impulse"),
		prop: K(),
		vector: $
	}),
	Y({
		...Lb,
		action: Q("camera"),
		x: q().optional(),
		y: q().optional(),
		zoom: q().positive().optional(),
		rotation: q().optional(),
		duration: q().min(0).optional(),
		ease: Hy.optional(),
		follow: X([K(), Zv()]).optional().describe("Actor id to follow from `at` (for `duration`, or until the next follow/frame); null stops"),
		offset: $.optional().describe("follow: framing offset from the actor's position (scene px)"),
		lag: q().min(0).optional().describe("follow / frame: smoothing lag in seconds (follow 0.3, frame 0.4)"),
		axes: Z(["x", "xy"]).optional().describe("follow: track only x (default) or x and y"),
		deadZone: $.optional().describe("follow: half size of the zone the actor can move in without moving the camera"),
		lookAhead: q().min(0).optional().describe("follow: lead the camera by this many seconds of the actor's velocity"),
		frame: X([J(K()).min(1), Zv()]).optional().describe("Keep these actors/props framed (auto position + zoom) from `at`; null stops"),
		padding: q().min(0).optional().describe("frame: margin around the targets in scene px (default 80)"),
		on: Z(["body", "face"]).optional().describe("frame: what to keep in shot — whole bodies (default) or faces (the posed \"face\" anchor, else \"head\": close-ups that follow a sitting or moving character)"),
		minZoom: q().positive().optional(),
		lock: X([Yv(), q().min(0)]).optional().describe("A `frame` that does not track: the framing measured once — at the action (`true`) or that many seconds after it — and held still (a locked-off shot)"),
		maxZoom: q().positive().optional(),
		band: dy([q(), q()]).optional().describe("frame: fixed vertical extent [top, bottom] (scene y): the targets are framed horizontally only, so a jump or a flight does not move the camera up and down"),
		blend: q().min(0).optional().describe("follow/frame: transition time in and out (default 0.6 s)"),
		path: J($).min(1).optional().describe("Move through these scene points along a smooth curve"),
		punch: q().gt(-1).optional().describe("Punch-in zoom: quick zoom multiplier pulse (e.g. 0.15; above -1)"),
		handheld: q().min(0).optional().describe("Handheld drift amplitude in px (0 = locked off)"),
		dolly: q().optional().describe("Vertigo/dolly zoom: background scale vs subject (0 = none)"),
		focus: X([q(), K()]).optional().describe("Depth in focus: a parallax value or an actor/prop/layer id"),
		blur: q().min(0).optional().describe("Depth-of-field strength: max blur in screen px (0 = off)"),
		focusRange: q().positive().optional().describe("Depth distance at which blur reaches `blur` (default 0.5)"),
		motionBlur: q().min(0).max(1).optional().describe("Motion blur shutter (0 = off, 0.5 = typical)")
	}),
	Y({
		...Lb,
		action: Q("transition"),
		type: Z([
			"fade",
			"iris",
			"wipe",
			"flash"
		]),
		duration: q().positive().optional(),
		mode: Z([
			"out",
			"in",
			"outIn"
		]).optional().describe("out = cover, in = uncover, outIn = cover then uncover (default)"),
		color: K().optional(),
		direction: Z([
			"left",
			"right",
			"up",
			"down"
		]).optional().describe("wipe direction (default right)"),
		target: X([K(), $]).optional().describe("iris center: actor/prop id or scene point (default screen center)")
	}),
	Y({
		...Lb,
		action: Q("fx"),
		type: Z(fo).describe("Cartoon effect"),
		actor: K().optional().describe("Attach to this actor (follows it, flips and scales with it)"),
		anchor: K().optional().describe("Actor anchor (default \"head\" if present; \"body\" for burst, \"origin\" for aura); \"origin\" = between the feet, \"body\" = the chest (60% of the way from the feet to the head anchor, unless the rig has its own \"body\" anchor)"),
		offset: $.optional().describe("Offset from the anchor in the character's setup space"),
		prop: K().optional().describe("At this prop (follows it as it moves)"),
		x: q().optional().describe("Scene x when not attached to an actor"),
		y: q().optional().describe("Scene y when not attached to an actor"),
		duration: q().positive().optional(),
		scale: q().positive().optional(),
		color: K().optional().describe("Ink color (default #1D2833)"),
		fill: K().optional().describe("Secondary color (drops, hearts, sparkles…)"),
		text: K().optional().describe("caption / speech: the text (speech: wrapped at about 20 characters, \\n breaks a line)"),
		style: Z([
			...yo,
			...hi,
			...bo
		]).optional().describe("caption: title | impact | ko | place. speech: say (default: a rounded balloon) | think (a cloud) | shout (a spiky burst). impactFrame: flash (default: the frame white, then black) | silhouette (actors and props as solid shapes on a plain backdrop, swapping tones halfway) | invert (the drawing's colours inverted) | posterize (the drawing in two tones, swapping halfway)"),
		angle: q().optional().describe("speedLines: direction of travel in degrees (0 = to the right)"),
		layer: Z(ho).optional().describe("speedLines/focusLines: \"behind\" the actors, over the set (default); \"replace\": a plain backdrop (`color` for speedLines, `fill` for focusLines) in place of the set, the actors drawn clean on top; \"over\": on top of everything. With `actor`, behind / replacing up to that actor only. Effects library (fire, smoke, splash, explosion, beam, magicCircle, shockwave, lightning): \"behind\" or \"over\" the actors (magicCircle defaults to behind, the others over)"),
		to: X([K(), $]).optional().describe("beam / lightning: the other end — an actor id (its chest), a prop id or a scene point. Default: a beam 900 units ahead, lightning from straight above"),
		tilt: q().min(0).max(1).optional().describe("magicCircle / shockwave / splash: how round the ground ring is seen (1 = a full circle, 0.3 = lying on the ground)")
	}),
	Y({
		...Lb,
		action: Q("shake"),
		duration: q().positive().optional(),
		amount: q().optional(),
		frequency: q().positive().optional()
	}),
	Y({
		...Lb,
		action: Q("sound"),
		audio: K(),
		volume: q().optional(),
		from: q().min(0).optional().describe("Start this many seconds into the file (one music track carried across the scenes of an episode)"),
		duration: q().positive().optional().describe("Stop after this many seconds (default: play the whole file, or until the scene ends with loop)"),
		loop: Yv().optional().describe("Repeat the file until `duration` or the end of the scene / shot (a music bed, an ambience)"),
		fadeIn: q().min(0).optional().describe("Seconds to rise from silence"),
		fadeOut: q().min(0).optional().describe("Seconds to fall to silence before the stop (needs duration, or a loop: it fades out at the scene's end)"),
		duck: q().min(0).max(1).optional().describe("Volume factor while anyone speaks (a `say` with audio): 0.3 keeps a music bed at 30 % under the lines")
	}),
	Y({
		...Lb,
		...Rb,
		action: Q("afterimage"),
		duration: q().positive().optional().describe("Seconds the actor leaves copies behind (default 0.5); the trail drains away after it"),
		count: q().int().min(1).max(12).optional().describe("Copies drawn at once (default 4)"),
		spacing: q().positive().optional().describe("Seconds between copies (default two drawings: 2 frames on ones and twos, 3 on threes…)"),
		color: K().optional().describe("Tint colour (default #5ec8ff)"),
		tint: q().min(0).max(1).optional().describe("How much the copies are tinted: 0 = the drawing, 1 = a flat coloured shape (default 0.6)"),
		opacity: q().min(0).max(1).optional().describe("Opacity of the nearest copy (default 0.5); farther ones fade out")
	}).describe("Afterimages: tinted, fading copies of the actor's past drawings left behind it (a dash, a dodge)"),
	Y({
		...Lb,
		actor: K().optional().describe("Only this actor (default: the scene's timing, for every actor without its own)"),
		action: Q("timing"),
		twos: Ab.describe("Frames per drawing from now on: 1 (ones: a sakuga beat), 2 (twos), 3 or 4 (a hold)")
	}).describe("Changes the cartoon timing (frames per drawing) from `at`, for the scene or one actor"),
	Y({
		...Lb,
		actor: K(),
		action: Q("freeze"),
		duration: q().positive().describe("Seconds the actor is held on the drawing it shows at `at`")
	}).describe("Freezes an actor: one drawing held for `duration` — pose, place, face, blinks and whatever it holds stand still (a comic hold, a commercial's end pose) — then it moves again from where the scene is by then"),
	Y({
		...Lb,
		...Rb,
		action: Q("stretch"),
		amount: q().min(-.9).describe("Stretch along `angle`: 0.5 = 1.5× as long (and 1/1.5 as thick); negative squashes (-0.3 = 0.7× along, 1/0.7 across)"),
		angle: q().optional().describe("Direction of the stretch on screen, degrees (default 90: vertical; 0 = horizontal)"),
		duration: q().positive().optional().describe("Seconds (default 0.4): in over the first 20%, held, springing back past rest once"),
		anchor: K().optional().describe("The point that stays put: \"origin\" (default, the feet), \"body\" (the chest) or a rig anchor")
	}).describe("Squash and stretch on demand: the actor's whole drawing stretched (area kept) for a gag"),
	Y({
		...Lb,
		...Rb,
		action: Q("smear"),
		duration: q().positive().optional().describe("Seconds (default 0.3)"),
		amount: q().min(0).max(1).optional().describe("Smear amount 0..1 during the span (default 1), as `animation.smear`")
	}).describe("Smears on demand: the actor's fast moves are smeared during the span (as `animation.smear`), whatever the scene's setting"),
	Y({
		...Lb,
		action: Q("scroll"),
		layer: K(),
		speed: X([q(), $]).describe("New scroll speed, art px per second (a number: along x); 0 stops it"),
		duration: q().min(0).optional().describe("Seconds to change speed (default 0.3, smooth); 0 = at once")
	}).describe("Changes a layer's scroll speed: a background sliding under a held character starts, stops or speeds up"),
	Y({
		...Lb,
		action: Q("light"),
		channel: K().describe("Lighting channel, e.g. lights.sun.intensity, lighting.ambient.opacity"),
		value: Uy,
		duration: q().min(0).optional(),
		ease: Hy.optional()
	}),
	Vy
]), Bb = [
	"before",
	"after",
	"meets",
	"metBy",
	"overlaps",
	"overlappedBy",
	"during",
	"contains",
	"starts",
	"startedBy",
	"finishes",
	"finishedBy",
	"equals"
], Vb = [
	"contact",
	"apart",
	"near",
	"at",
	"facing",
	"inFrame",
	"outOfFrame",
	"visible",
	"hidden",
	"still",
	"moving",
	"holding",
	"speaking",
	"playing",
	"order"
], Hb = K().describe("What is measured: an actor id (\"ana\": its origin, between the feet; its posed head for `facing` targets and `inFrame`), an actor anchor (\"ana.hand\", \"ana.head\") or a prop id (\"cup\": its placed origin)"), Ub = Y({
	at: q().min(0).optional().describe("One moment (seconds)"),
	from: q().min(0).optional().describe("Start of the span (seconds; default the scene's start, or the action's)"),
	to: q().min(0).optional().describe("End of the span (seconds; default the scene's end, or the action's)"),
	during: K().optional().describe("The time span of an action: its `id`, or \"#<index>\" in the script"),
	after: K().optional().describe("From the end of this action (its id or #index) to `to` (default the scene's end)"),
	before: K().optional().describe("From `from` (default 0) to the start of this action")
}).describe("When it must hold (default: the whole scene)"), Wb = Y({
	id: K().optional().describe("A name for the report"),
	that: Z(Vb).describe("The predicate (see FORMAT §3.11)"),
	subject: Hb.optional().describe("What the predicate is about (all but `order`)"),
	object: X([Hb, $]).optional().describe("The other thing or a scene point: contact / apart / near / facing / holding (a prop)"),
	within: q().min(0).optional().describe("Distance (scene px) for contact (default 6% of the subject's height), near and at (default 12%)"),
	min: q().min(0).optional().describe("Least distance (scene px) for apart (default 12% of the subject's height)"),
	x: q().optional().describe("`at`: the scene x it must be at"),
	y: q().optional().describe("`at`: the scene y (optional)"),
	speed: q().min(0).optional().describe("still / moving: the speed (scene px/s) that separates them (default 5% of the subject's height per second)"),
	clip: K().optional().describe("`playing`: the clip"),
	margin: q().min(0).max(.5).optional().describe("inFrame / outOfFrame: the margin kept inside the frame's edges, as a fraction of its size (default 0.03)"),
	mode: Z([
		"always",
		"sometime",
		"end"
	]).optional().describe("always (default): on every sampled frame of the span; sometime: on at least one; end: on the span's last frame"),
	first: K().optional().describe("`order`: an action (id or #index)"),
	relation: Z(Bb).optional().describe("`order`: how `first`'s span relates to `second`'s (Allen's relations; spans within one frame count as touching)"),
	second: K().optional().describe("`order`: another action (id or #index)"),
	when: Ub.optional(),
	severity: Z(["error", "warning"]).optional().describe("How a failure is reported (default error)"),
	note: K().optional().describe("Why it matters (repeated in the report)")
}).describe("An expectation about the animation, verified on the evaluated frames by `checkScene` / `toon check`"), Gb = X([K().describe("A check code to skip everywhere"), Y({
	code: K(),
	actor: K().optional(),
	from: q().min(0).optional(),
	to: q().min(0).optional()
})]), Kb = Y({
	expect: J(Wb).optional().describe("Expectations written from the script before animating: verified on every sampled frame"),
	ignore: J(Gb).optional().describe("Automatic checks to skip (a slide on ice that is meant): a code, or a code for one actor and span")
}).describe("What `checkScene` / `toon check` verifies besides its automatic checks (FORMAT §3.11). Rendering ignores it"), qb = Y({
	$schema: K().optional(),
	format: Q("toon-scene"),
	version: Q(1),
	width: q().int().positive(),
	height: q().int().positive(),
	fps: q().positive(),
	duration: q().positive(),
	clock: q().optional().describe("What the scene's time 0 is on the clock of the film it is a part of (seconds, default 0): the characters' behaviours (blinks, breathing, sway) run on that clock, so a film cut into several scenes keeps them going across its cuts instead of starting them again in every scene"),
	background: K().optional(),
	characters: py(K(), K()).describe("Character id → path/URL of a .toon.json"),
	audio: py(K(), K()).optional(),
	lipsync: py(K(), K()).optional(),
	world: Y({
		gravity: $.optional(),
		ground: q().optional(),
		walls: Yv().optional(),
		rate: q().positive().optional(),
		surfaces: J(wb).optional().describe("Walkable ground lines (branches, hills, floors)")
	}).optional(),
	camera: Y({
		x: q().optional(),
		y: q().optional(),
		zoom: q().positive().optional(),
		rotation: q().optional(),
		handheld: q().min(0).optional(),
		dolly: q().optional(),
		focus: X([q(), K()]).optional(),
		blur: q().min(0).optional(),
		focusRange: q().positive().optional(),
		motionBlur: q().min(0).max(1).optional(),
		bounds: dy([
			q(),
			q(),
			q(),
			q()
		]).optional().describe("[minX, minY, maxX, maxY]: the view never shows outside this scene area")
	}).optional(),
	lighting: kb.optional(),
	animation: jb.optional(),
	layers: J(Cb).optional(),
	actors: J(Mb).optional(),
	props: J(Pb).optional(),
	tracks: Gy.optional(),
	script: J(zb).optional(),
	checks: Kb.optional()
}), Jb = Y({
	type: Z([
		"cut",
		"crossfade",
		"fade",
		"iris",
		"wipe",
		"flash"
	]),
	duration: q().min(0).optional(),
	color: K().optional(),
	direction: Z([
		"left",
		"right",
		"up",
		"down"
	]).optional(),
	target: X([K(), $]).optional().describe("iris center: actor id or screen point")
});
Y({
	$schema: K().optional(),
	format: Q("toon-sequence"),
	version: Q(1),
	width: q().int().positive(),
	height: q().int().positive(),
	fps: q().positive(),
	scenes: py(K(), K()).describe("Scene id → path/URL of a .scene.json"),
	shots: J(Y({
		scene: K(),
		from: q().min(0).optional().describe("Start time inside the scene (default 0)"),
		duration: q().positive().optional().describe("Shot length (default: rest of the scene)"),
		transition: Jb.optional().describe("Transition from the previous shot into this one"),
		muteSpeech: Yv().optional().describe("Show the scene without its speech (no lip sync, no voice audio): replays under other audio"),
		speed: q().refine((e) => e !== 0, "speed cannot be 0").optional().describe("Scene seconds per shot second (default 1); negative plays it backwards from `from` (a tape rewinding). A shot not at speed 1 is silent"),
		overlay: Z(["vhs"]).optional().describe("Drawn over the shot: `vhs` — a tape rewinding (scanlines, a rolling tracking band, colour fringes, ◀◀)")
	})).min(1)
});
//#endregion
export { qb as SceneSchema, vb as ToonSchema, Cu as compileScene, Uu as evaluateScene, il as frameToSVG };

export const THIRD_PARTY_NOTICES="animeStudio\nMIT License\n\nCopyright (c) 2026 Dener Fernandes\n\nPermission is hereby granted, free of charge, to any person obtaining a copy\nof this software and associated documentation files (the \"Software\"), to deal\nin the Software without restriction, including without limitation the rights\nto use, copy, modify, merge, publish, distribute, sublicense, and/or sell\ncopies of the Software, and to permit persons to whom the Software is\nfurnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all\ncopies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED \"AS IS\", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR\nIMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,\nFITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE\nAUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER\nLIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,\nOUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE\nSOFTWARE.\n\nzod\nMIT License\n\nCopyright (c) 2025 Colin McDonnell\n\nPermission is hereby granted, free of charge, to any person obtaining a copy\nof this software and associated documentation files (the \"Software\"), to deal\nin the Software without restriction, including without limitation the rights\nto use, copy, modify, merge, publish, distribute, sublicense, and/or sell\ncopies of the Software, and to permit persons to whom the Software is\nfurnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all\ncopies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED \"AS IS\", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR\nIMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,\nFITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE\nAUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER\nLIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,\nOUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE\nSOFTWARE.\n\nsvg-pathdata\nThe MIT License (MIT)\nCopyright © 2017 Nicolas Froidure\n\nPermission is hereby granted, free of charge, to any person obtaining a copy\nof this software and associated documentation files (the “Software”), to deal\nin the Software without restriction, including without limitation the rights\nto use, copy, modify, merge, publish, distribute, sublicense, and/or sell\ncopies of the Software, and to permit persons to whom the Software is\nfurnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in\nall copies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED “AS IS”, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR\nIMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,\nFITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE\nAUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER\nLIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,\nOUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN\nTHE SOFTWARE.\n";
