(ns accordion-muse.handler
  (:require [accordion-muse.routes.home :as home]
            [accordion-muse.routes.auth :as auth]
            [accordion-muse.routes.juglares :as juglares]
            [accordion-muse.routes.composiciones :as composiciones]
            [accordion-muse.routes.parrandas :as parrandas]
            [accordion-muse.routes.comentarios :as comentarios]
            [accordion-muse.middleware :as middleware]
            [accordion-muse.middleware.auth :as auth-mw]
            [accordion-muse.db.core :as db]
            [ring.util.response :as resp]
            [buddy.auth.middleware :refer [wrap-authentication]]
            [reitit.ring :as ring]
            [reitit.ring.middleware.parameters :as params]))

(def app
  (-> (ring/ring-handler
       (ring/router
        [["/" home/routes]
         ["/api/auth" auth/routes]
         ;; Rutas explícitas (path completo) para evitar 404 con anidamiento ""
         ["/api/juglares" {:get  juglares/list-handler
                           :post {:handler juglares/create-handler}}]
         ["/api/juglares/:id" {:get    juglares/get-handler
                              :put    juglares/update-handler
                              :delete juglares/delete-handler}]
         ;; Rutas explícitas para composiciones (evitar 404 POST)
         ["/api/composiciones" {:get  composiciones/list-handler
                                :post {:handler composiciones/create-handler}}]
         ["/api/composiciones/:id" {:get    composiciones/get-handler
                                   :put    composiciones/update-handler
                                   :delete composiciones/delete-handler}]
         ;; Rutas explícitas para parrandas (evitar 404 POST)
         ["/api/parrandas" {:get  parrandas/list-handler
                            :post {:handler parrandas/create-handler}}]
         ["/api/parrandas/:id" {:get parrandas/get-handler
                      :put {:handler parrandas/update-handler}}]
         ["/api/parrandas/:parranda-id/items" {:get  (fn [req] (resp/response (db/get-parranda-items (get-in req [:path-params :parranda-id]))))
                                               :post {:middleware [auth-mw/wrap-require-auth]
                                                      :handler (fn [req]
                                                                 (let [parranda-id (Long/parseLong (str (get-in req [:path-params :parranda-id] "0")))
                                                                       body (:body req)
                                                                       {:keys [composicion_id orden anecdota]} body]
                                                                   (if (and composicion_id (number? orden) (string? anecdota))
                                                                     (resp/status (resp/response (db/add-parranda-item! parranda-id {:composicion_id (long composicion_id) :orden (int orden) :anecdota anecdota})) 201)
                                                                     (resp/status (resp/response {:error "Faltan composicion_id, orden o anecdota (texto)."}) 400))))}}]
         ["/api/parrandas/:parranda-id/items/:id" {:put    {:middleware [auth-mw/wrap-require-auth] :handler (fn [req] (resp/response (db/update-parranda-item! (get-in req [:path-params :id]) (:body req))))}
                                                  :delete {:middleware [auth-mw/wrap-require-auth] :handler (fn [req] (db/delete-parranda-item! (get-in req [:path-params :id])) (resp/status (resp/response nil) 204))}}]
         ["/api/comentarios" comentarios/routes]]
        {:data {:middleware [params/parameters-middleware
                             middleware/wrap-json
                             middleware/wrap-cors]}})
       (ring/create-default-handler))
      auth-mw/wrap-token
      (wrap-authentication (auth-mw/token-backend-instance))))
