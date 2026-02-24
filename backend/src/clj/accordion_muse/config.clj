(ns accordion-muse.config
  (:require [clojure.java.io :as io]
            [clojure.edn :as edn]))

(def config-state (atom nil))

(defn load-config! []
  (let [defaults {:http-port 3000
                  :host "0.0.0.0"
                  :voltdb-hosts "localhost"
                  :voltdb-enabled false
                  :jwt-secret "dev-secret-change-in-prod"}
        from-env {:http-port (when-let [p (System/getenv "PORT")] (Long/parseLong p))
                  :host (System/getenv "HOST")
                  :voltdb-hosts (System/getenv "VOLTDB_HOSTS")
                  :voltdb-enabled (when-let [e (System/getenv "VOLTDB_ENABLED")] (not= "false" e))
                  :jwt-secret (System/getenv "JWT_SECRET")}
        from-file (try (when-let [r (io/resource "config.edn")]
                         (edn/read-string (slurp r)))
                       (catch Exception _ nil))
        merged (merge defaults (into {} (remove (comp nil? val) from-file)) (into {} (remove (comp nil? val) from-env)))]
    (reset! config-state (update merged :http-port #(long (or % 3000))))))

(defn config [k & [default]]
  (get @config-state k default))
