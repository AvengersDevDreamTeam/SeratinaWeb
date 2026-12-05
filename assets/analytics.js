// PostHog Cloud EU, cookieless_mode 'always': nothing stored in the browser (no consent banner); PostHog derives a
// daily-rotating visitor id server-side. Requires "Enable cookieless tracking" in project settings, else events are dropped.
// Only pageviews, store badge clicks, ticket link clicks (event pages) and, on poll pages, poll_voted / poll_open_app_click are sent (free plan: 1M events/month).
(function () {
  var POSTHOG_KEY = 'phc_yiexZnSu2YP8jNUV3Pr8ounDWvLYuy7RQYBeUFn4CVr3';
  if (POSTHOG_KEY === 'phc_REPLACE_ME') return;

  // Official posthog-js loader snippet (loads array.js from eu-assets.i.posthog.com)
  !function(t,e){var o,n,p,r;e.__SV||(window.posthog&&window.posthog.__loaded)||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="init capture register register_once register_for_session unregister unregister_for_session getFeatureFlag getFeatureFlagPayload isFeatureEnabled reloadFeatureFlags updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures on onFeatureFlags onSessionId getSurveys getActiveMatchingSurveys renderSurvey canRenderSurvey getNextSurveyStep identify setPersonProperties group resetGroups setPersonPropertiesForFlags resetPersonPropertiesForFlags setGroupPropertiesForFlags resetGroupPropertiesForFlags reset get_distinct_id getGroups get_session_id get_session_replay_url alias set_config startSessionRecording stopSessionRecording sessionRecordingStarted captureException loadToolbar get_property getSessionProperty createPersonProfile opt_in_capturing opt_out_capturing has_opted_in_capturing has_opted_out_capturing clear_opt_in_out_capturing debug".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);

  posthog.init(POSTHOG_KEY, {
    api_host: 'https://eu.i.posthog.com',
    cookieless_mode: 'always',
    autocapture: false,
    capture_pageview: true,
    capture_pageleave: false,
    disable_session_recording: true,
    advanced_disable_feature_flags: true,
    disable_surveys: true
  });

  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('a[data-track]');
    if (el) posthog.capture(el.dataset.track, { store: el.dataset.store, page: location.pathname });
  });
})();
