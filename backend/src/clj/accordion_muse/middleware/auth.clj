(ns accordion-muse.middleware.auth
  "Middleware de autenticación: registro previo obligatorio para comentarios y reacciones."
  (:require [buddy.auth :refer [authenticated?]]
            [buddy.auth.backends.token :refer [token-backend]]
            [buddy.auth.middleware :refer [wrap-authentication]]
            [buddy.sign.jwt :as jwt]
            [accordion-muse.config :as config]
            [ring.util.response :as resp]))

(defn extract-bearer-token [req]
  (when-let [auth (get-in req [:headers "authorization"])]
    (when (clojure.string/starts-with? (str auth) "Bearer ")
      (clojure.string/trim (subs (str auth) 7)))))

(defn wrap-token [handler]
  (fn [req]
    (handler (assoc req :token (extract-bearer-token req)))))

(defn token-backend-instance []
  (token-backend {:token-name "Bearer"
                  :authfn (fn [req token]
                            (try
                              (when token
                                (let [claims (jwt/unsign token (config/config :jwt-secret))]
                                  {:id (:id claims) :email (:email claims)}))
                              (catch Exception _ nil)))}))

(defn wrap-require-auth [handler]
  (fn [req]
    (if (authenticated? req)
      (handler req)
      (resp/status (resp/response {:error "No autenticado. Registro previo obligatorio."}) 401))))

(defn user-id [req]
  (get-in req [:identity :id]))

(defn bearer-user-id
  "Lee el header Authorization: Bearer <jwt>, verifica el JWT y devuelve :id del usuario o nil."
  [req]
  (when-let [token (extract-bearer-token req)]
    (try
      (when-let [claims (jwt/unsign token (config/config :jwt-secret))]
        (:id claims))
      (catch Exception _ nil))))
