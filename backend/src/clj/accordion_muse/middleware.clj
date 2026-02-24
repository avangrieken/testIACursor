(ns accordion-muse.middleware
  (:require [ring.middleware.json :refer [wrap-json-response wrap-json-body]]
            [ring.util.response :as resp]))

(defn wrap-json [handler]
  (-> handler
      (wrap-json-body {:keywords? true})
      (wrap-json-response)))

(defn wrap-cors [handler]
  (fn [req]
    (let [response (handler req)]
      (-> response
          (resp/header "Access-Control-Allow-Origin" "*")
          (resp/header "Access-Control-Allow-Methods" "GET, POST, PUT, PATCH, DELETE, OPTIONS")
          (resp/header "Access-Control-Allow-Headers" "Content-Type, Authorization")))))
