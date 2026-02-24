(ns accordion-muse.routes.comentarios
  (:require [accordion-muse.db.core :as db]
            [accordion-muse.middleware.auth :as auth]
            [ring.util.response :as resp]))

(def list-handler
  (fn [req]
    (let [parranda-id (get-in req [:query-params "parranda_id"])]
      (resp/response (db/list-comentarios parranda-id)))))

(def create-handler
  (fn [req]
    (let [body (:body req)
          ;; Autenticación directa por Bearer JWT (evita depender del middleware global)
          usuario-id (or (auth/user-id req) (auth/bearer-user-id req))]
      (cond
        (nil? body)
        (resp/status (resp/response {:error "Cuerpo vacío o no es JSON."}) 400)
        (nil? usuario-id)
        (resp/status (resp/response {:error "No autenticado. Registro previo obligatorio."}) 401)
        :else
        (resp/status (resp/response (db/create-comentario! usuario-id body)) 201)))))

(def routes
  [[""
    {:get  list-handler
     :post {:handler create-handler}}]])
