(ns accordion-muse.core
  (:require [accordion-muse.handler :as handler]
            [accordion-muse.config :as config]
            [accordion-muse.db.core :as db]
            [ring.adapter.jetty :as jetty])
  (:gen-class))

(defn -main [& _]
  (config/load-config!)
  (db/connect!)
  (let [port (config/config :http-port 3000)
        host (config/config :host "0.0.0.0")]
    (jetty/run-jetty handler/app {:port port :host host :join? true})))
