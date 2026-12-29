(function () {
  "use strict";
  var endpoint = "https://abacus.jasoncameron.dev/hit/drunk-kraken.github.io/";
  var aliases = {
    x: "x", devto: "devto", hashnode: "hashnode",
    harbor: "harbor", bloodharbor: "harbor", bloodbyexample: "harbor", brimstone: "harbor",
    discord: "discord", "blood-discord": "discord",
    newsletters: "newsletters", newsletter: "newsletters", "state-of-blood": "newsletters", stateofblood: "newsletters",
    reddit: "reddit", quora: "quora"
  };
  var storageKey = "drunk-kraken-acquisition";
  var params = new URLSearchParams(location.search);
  var incoming = params.get("utm_source");
  var acquisition = null;
  function validContent(v) { return typeof v === "string" && /^[a-z0-9-]{1,24}$/.test(v); }
  try { acquisition = JSON.parse(sessionStorage.getItem(storageKey) || "null"); } catch (e) { acquisition = null; }
  if (!acquisition ||
      !Object.prototype.hasOwnProperty.call(aliases, acquisition.channel)) acquisition = null;
  if (incoming !== null) {
    acquisition = Object.prototype.hasOwnProperty.call(aliases, incoming)
      ? {channel: aliases[incoming], content: validContent(params.get("utm_content")) ? params.get("utm_content") : ""}
      : null;
    try {
      if (acquisition) sessionStorage.setItem(storageKey, JSON.stringify(acquisition));
      else sessionStorage.removeItem(storageKey);
    } catch (e) {}
  }
  var channel = acquisition ? acquisition.channel : "direct";

  function expirePromo() {
    if (Date.now() < Date.parse("2027-01-12T02:59:00Z")) return;
    document.querySelectorAll("[data-bloodlaunch]").forEach(function (el) { el.hidden = true; el.style.display = "none"; });
  }
  expirePromo();
  document.addEventListener("DOMContentLoaded", expirePromo);

  function hit(event) {
    if (location.hostname !== "drunk-kraken.github.io") return;
    var day = new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString().slice(0, 10);
    fetch(endpoint + event + "-" + channel + "-" + day, {
      method: "GET", keepalive: true, credentials: "omit", referrerPolicy: "no-referrer"
    }).catch(function () {});
  }
  hit("visits");

  function storeLink(event) {
    var a = event.target && event.target.closest ? event.target.closest("a[href]") : null;
    if (!a) return null;
    var u;
    try { u = new URL(a.href, location.href); } catch (e) { return null; }
    if (u.hostname === "whop.com" || u.hostname === "www.whop.com" || u.hostname === "blueprintkits.gumroad.com") return {a:a,u:u};
    return null;
  }
  var checkoutPaths = ["/checkout/ch_XleeOd85YDv2pqj", "/checkout/ch_cCNRZIqVfWvL7V0", "/checkout/ch_0TH7stslrc6wRuu", "/checkout/ch_rWDsFRbvG47HJlD", "/checkout/ch_Y495Kpuys7GqsfE", "/checkout/ch_YGKwYMz0jKMTUw6", "/checkout/ch_C5VbnHhbBAYyRWI"];
  var checkoutByChannel = {
    "x": "https://whop.com/checkout/ch_XleeOd85YDv2pqj/",
    "devto": "https://whop.com/checkout/ch_cCNRZIqVfWvL7V0/",
    "hashnode": "https://whop.com/checkout/ch_0TH7stslrc6wRuu/",
    "harbor": "https://whop.com/checkout/ch_rWDsFRbvG47HJlD/",
    "newsletters": "https://whop.com/checkout/ch_Y495Kpuys7GqsfE/",
    "discord": "https://whop.com/checkout/ch_YGKwYMz0jKMTUw6/",
    "reddit": "https://whop.com/checkout/ch_C5VbnHhbBAYyRWI/"
};
  function attribute(event) {
    var link = storeLink(event);
    if (!link || !acquisition) return link;
    var checkouts = checkoutPaths;
    if ((link.u.hostname === "whop.com" || link.u.hostname === "www.whop.com") &&
        (checkouts.indexOf(link.u.pathname.replace(/\/$/, "")) !== -1 ||
         /^\/checkout\/plan_gHnxlBqbMUIr8\/?$/.test(link.u.pathname))) {
      var target = Object.prototype.hasOwnProperty.call(checkoutByChannel, acquisition.channel)
        ? checkoutByChannel[acquisition.channel] : null;
      if (target) {
        link.u = new URL(target);
        link.a.href = target;
        return link;
      }
    }
    link.u.searchParams.set("utm_source", acquisition.channel);
    link.u.searchParams.set("utm_campaign", "blood-ene");
    var medium = {x:"social",devto:"article",hashnode:"article",harbor:"article",discord:"community",newsletters:"newsletter",reddit:"community",quora:"community"};
    link.u.searchParams.set("utm_medium", medium[acquisition.channel] || "article");
    if (acquisition.content) link.u.searchParams.set("utm_content", acquisition.content);
    else link.u.searchParams.delete("utm_content");
    link.a.href = link.u.toString();
    return link;
  }
  // Update before opening a link normally, in a new tab, or from the context menu.
  ["pointerdown", "contextmenu", "focusin"].forEach(function (name) {
    document.addEventListener(name, attribute, true);
  });
  document.addEventListener("click", function (event) {
    if (attribute(event)) hit("clicks");
  }, true);
  document.addEventListener("auxclick", function (event) {
    if (event.button === 1 && attribute(event)) hit("clicks");
  }, true);
})();
