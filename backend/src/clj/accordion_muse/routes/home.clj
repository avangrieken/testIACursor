(ns accordion-muse.routes.home
  (:require [ring.util.response :as resp]))

(def ^:private index-html
  (str "<!DOCTYPE html><html lang=\"es\"><head><meta charset=\"UTF-8\"/>"
       "<title>The Accordion Digital Muse - API</title></head><body>"
       "<h1>The Accordion Digital Muse</h1><p><strong>Este es el backend (API).</strong></p>"
       "<p>Para crear juglares, composiciones y parrandas, abre la <strong>aplicación frontend</strong>:</p>"
       "<p><a href=\"http://localhost:3001\">http://localhost:3001</a> (o el puerto donde hayas iniciado el frontend)</p>"
       "<p>En otra terminal: <code>cd frontend && node server.js</code></p>"
       "<hr/><p>API: <a href=\"/api/juglares\">/api/juglares</a> | "
       "<a href=\"/api/composiciones\">/api/composiciones</a> | "
       "<a href=\"/api/parrandas\">/api/parrandas</a></p></body></html>"))

(def routes
  [[""
    {:get (fn [_] (-> (resp/response index-html)
                      (resp/content-type "text/html; charset=utf-8")))}]])
