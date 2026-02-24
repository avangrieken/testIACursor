(ns accordion-muse.routes.parrandas
  "Rutas de parrandas (listas de reproducción narrativas). Incluye endpoint clave para registrar anécdotas."
  (:require [accordion-muse.db.core :as db]
            [accordion-muse.middleware.auth :as auth]
            [buddy.auth :refer [authenticated?]]
            [ring.util.response :as resp]))

(defn require-auth-handler [handler]
  (fn [req]
    (if (authenticated? req)
      (handler req)
      (resp/status (resp/response {:error "Registro previo obligatorio para crear parrandas y anécdotas."}) 401))))

(def list-handler
  (fn [req]
    (let [usuario-id (auth/user-id req)]
      (resp/response (db/list-parrandas usuario-id)))))

(def create-handler
  (fn [req]
    (let [usuario-id (auth/user-id req)
          body (:body req)]
      (if (nil? body)
        (resp/status (resp/response {:error "Cuerpo vacío o no es JSON."}) 400)
        (resp/status (resp/response (db/create-parranda! usuario-id body)) 201)))))

(defn get-handler [req]
  (resp/response (db/get-parranda (get-in req [:path-params :id]))))

(defn update-handler [req]
  (let [id (get-in req [:path-params :id])
        body (:body req)]
    (if (nil? body)
      (resp/status (resp/response {:error "Cuerpo vacío o no es JSON."}) 400)
      (resp/response (db/update-parranda! id body)))))

(def routes
  [[""
    {:get  list-handler
     :post {:handler create-handler}}
    ["/:id"
     {:get get-handler
      :put {:handler update-handler}}]
    ["/:parranda-id/items"
     {:get (fn [req]
             (let [parranda-id (get-in req [:path-params :parranda-id])]
               (resp/response (db/get-parranda-items parranda-id))))
      ;; Endpoint clave: registrar una anécdota en un ítem de parranda
      :post {:middleware [auth/wrap-require-auth]
             :handler (fn [req]
                        (let [parranda-id (Long/parseLong (str (get-in req [:path-params :parranda-id] "0")))
                              body (:body req)
                              {:keys [composicion_id orden anecdota]} body]
                          (if (and composicion_id (number? orden) (string? anecdota))
                            (resp/status
                             (resp/response
                              (db/add-parranda-item!
                               parranda-id
                               {:composicion_id (long composicion_id)
                                :orden (int orden)
                                :anecdota anecdota}))
                             201)
                            (resp/status (resp/response {:error "Faltan composicion_id, orden o anecdota (texto)."}) 400))))}}]
    ["/:parranda-id/items/:id"
     {:put {:middleware [auth/wrap-require-auth]
            :handler (fn [req]
                       (let [id (get-in req [:path-params :id])
                             body (:body req)]
                         (resp/response (db/update-parranda-item! id body))))}
      :delete {:middleware [auth/wrap-require-auth]
               :handler (fn [req]
                          (db/delete-parranda-item! (get-in req [:path-params :id]))
                          (resp/status (resp/response nil) 204))}}]]])
