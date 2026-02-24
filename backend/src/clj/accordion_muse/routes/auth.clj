(ns accordion-muse.routes.auth
  "Registro y login con JWT. Registro obligatorio para comentarios y reacciones."
  (:require [accordion-muse.db.core :as db]
            [accordion-muse.config :as config]
            [buddy.hashers :as hashers]
            [buddy.sign.jwt :as jwt]
            [ring.util.response :as resp]))

(defn register [{:keys [body]}]
  (let [{:keys [email nombre password]} body]
    (cond
      (or (empty? (str email)) (empty? (str nombre)) (empty? (str password)))
      (resp/status (resp/response {:error "Faltan email, nombre o password."}) 400)
      (db/get-usuario-by-email email)
      (resp/status (resp/response {:error "Ya existe un usuario con ese email."}) 409)
      :else
      (let [password_hash (hashers/derive password {:alg :bcrypt+sha512})
            user (db/create-usuario! {:email email :nombre nombre :password_hash password_hash})]
        (resp/status (resp/response (select-keys user [:id :email :nombre])) 201)))))

(defn login [{:keys [body]}]
  (let [{:keys [email password]} body]
    (if (or (empty? (str email)) (empty? (str password)))
      (resp/status (resp/response {:error "Faltan email o password."}) 400)
      (if-let [user (db/get-usuario-by-email email)]
        (if (hashers/check password (:password_hash user))
          (let [claims {:id (:id user) :email (:email user)}
                token (jwt/sign claims (config/config :jwt-secret) {:alg :hs256})]
            (resp/response {:token token :user (select-keys user [:id :email :nombre])}))
          (resp/status (resp/response {:error "Credenciales incorrectas."}) 401))
        (resp/status (resp/response {:error "Credenciales incorrectas."}) 401)))))

(def routes
  [["/register"
    {:post {:handler register}}]
   ["/login"
    {:post {:handler login}}]])
