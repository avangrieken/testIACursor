(ns accordion-muse.routes.composiciones
  (:require [accordion-muse.db.core :as db]
            [ring.util.response :as resp]))

(def list-handler
  (fn [req]
    (let [juglar-id (get-in req [:query-params "juglar_id"])]
      (resp/response (db/list-composiciones juglar-id)))))

(def create-handler
  (fn [req]
    (if (nil? (:body req))
      (resp/status (resp/response {:error "Cuerpo vacío o no es JSON."}) 400)
      (resp/status (resp/response (db/create-composicion! (:body req))) 201))))

(defn get-handler [req]
  (resp/response (db/get-composicion (get-in req [:path-params :id]))))

(defn update-handler [req]
  (resp/response (db/update-composicion! (get-in req [:path-params :id]) (:body req))))

(defn delete-handler [req]
  (db/delete-composicion! (get-in req [:path-params :id]))
  (resp/status (resp/response nil) 204))

(def routes
  [[""
    {:get  list-handler
     :post {:handler create-handler}}
    ["/:id"
     {:get    get-handler
      :put    update-handler
      :delete delete-handler}]]])
