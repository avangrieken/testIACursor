(ns accordion-muse.routes.juglares
  (:require [accordion-muse.db.core :as db]
            [ring.util.response :as resp]))

(def list-handler (fn [_] (resp/response (db/list-juglares))))

(def create-handler
  (fn [req]
    (let [body (:body req)]
      (if (nil? body)
        (resp/status (resp/response {:error "Cuerpo de la petición vacío o no es JSON."}) 400)
        (resp/status (resp/response (db/create-juglar! body)) 201)))))

(defn get-handler [req]
  (resp/response (db/get-juglar (get-in req [:path-params :id]))))

(defn update-handler [req]
  (resp/response (db/update-juglar! (get-in req [:path-params :id]) (:body req))))

(defn delete-handler [req]
  (db/delete-juglar! (get-in req [:path-params :id]))
  (resp/status (resp/response nil) 204))

(def routes
  [[""
    {:get  list-handler
     :post {:handler create-handler}}
    ["/:id"
     {:get    get-handler
      :put    update-handler
      :delete delete-handler}]]])
