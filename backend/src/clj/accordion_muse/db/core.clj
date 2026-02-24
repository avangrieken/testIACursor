(ns accordion-muse.db.core
  "Almacenamiento en memoria. Para VoltDB, descomentar dependencia en project.clj y usar db/voltdb.clj."
  (:require [accordion-muse.config :as config]))

(def conn (atom nil))

(def mem-juglares (atom {}))
(def mem-composiciones (atom {}))
(def mem-parrandas (atom {}))
(def mem-parranda-items (atom {}))
(def mem-usuarios (atom {}))
(def mem-comentarios (atom {}))
(def id-counter (atom 100000))

(defn next-id! [] (long (swap! id-counter inc)))

(defn connect! []
  (reset! conn {:voltdb false})
  (println "Base de datos en memoria lista."))

(defn- use-voltdb? [] (true? (get @conn :voltdb)))

;; --- Usuarios (para auth) ---
(defn get-usuario-by-email [email]
  (first (filter #(= email (:email %)) (vals @mem-usuarios))))

(defn create-usuario! [{:keys [email nombre password_hash]}]
  (let [id (next-id!)]
    (swap! mem-usuarios assoc id {:id id :email email :nombre nombre :password_hash password_hash})
    {:id id :email email :nombre nombre}))

;; --- Juglares ---
(defn list-juglares []
  (vals @mem-juglares))

(defn get-juglar [id]
  (let [id (long (if (string? id) (Long/parseLong id) id))]
    (get @mem-juglares id)))

(defn create-juglar! [m]
  (let [id (next-id!)
        m' (when (map? m) (into {} (for [[k v] m] [(if (keyword? k) k (keyword (name k))) v])))
        data (merge {:nombre nil :apodo nil :biografia nil :imagen_url nil} m' {:id id})]
    (swap! mem-juglares assoc id data)
    (select-keys data [:id :nombre :apodo :biografia :imagen_url])))

(defn update-juglar! [id m]
  (let [id (long (if (string? id) (Long/parseLong id) id))]
    (when-let [prev (get @mem-juglares id)]
      (swap! mem-juglares assoc id (merge prev m)))
    (assoc m :id id)))

(defn delete-juglar! [id]
  (let [id (long (if (string? id) (Long/parseLong id) id))]
    (swap! mem-juglares dissoc id)
    true))

;; --- Composiciones ---
(defn list-composiciones [juglar-id]
  (if (and juglar-id (not= "" (str juglar-id)))
    (filter #(= (long (Long/parseLong (str juglar-id))) (long (:juglar_id %))) (vals @mem-composiciones))
    (vals @mem-composiciones)))

(defn get-composicion [id]
  (let [id (long (if (string? id) (Long/parseLong id) id))]
    (get @mem-composiciones id)))

(defn create-composicion! [m]
  (let [id (next-id!)
        juglar_id (long (or (:juglar_id m) 0))]
    (swap! mem-composiciones assoc id (assoc m :id id :juglar_id juglar_id))
    (assoc m :id id)))

(defn update-composicion! [id m]
  (let [id (long (if (string? id) (Long/parseLong id) id))]
    (when-let [prev (get @mem-composiciones id)]
      (swap! mem-composiciones assoc id (merge prev m)))
    (assoc m :id id)))

(defn delete-composicion! [id]
  (let [id (long (if (string? id) (Long/parseLong id) id))]
    (swap! mem-composiciones dissoc id)
    true))

;; --- Parrandas e ítems (anécdotas) ---
(defn list-parrandas [usuario-id]
  (if usuario-id
    (filter #(= (long (if (string? usuario-id) (Long/parseLong usuario-id) usuario-id)) (long (:usuario_id %)))
            (vals @mem-parrandas))
    (vals @mem-parrandas)))

(defn get-parranda [id]
  (let [id (long (if (string? id) (Long/parseLong id) id))]
    (get @mem-parrandas id)))

(defn create-parranda! [usuario-id m]
  (let [id (next-id!)
        uid (cond (nil? usuario-id) 0
                  (string? usuario-id) (long (Long/parseLong usuario-id))
                  :else (long usuario-id))
        {:keys [titulo descripcion es_publica youtube_url]} (when (map? m) m)
        desc (or descripcion "")
        pub (int (if (nil? es_publica) 1 (if es_publica 1 0)))
        yt (when (and youtube_url (string? youtube_url) (not= "" (str youtube_url))) (str youtube_url))]
    (swap! mem-parrandas assoc id {:id id :usuario_id uid :titulo (or titulo "") :descripcion desc :es_publica pub :youtube_url yt})
    (assoc (or m {}) :id id :usuario_id uid)))

(defn update-parranda! [id m]
  (let [id (long (if (string? id) (Long/parseLong id) id))]
    (when-let [prev (get @mem-parrandas id)]
      (let [updates (select-keys (if (map? m) (into {} (for [[k v] m] [(if (keyword? k) k (keyword (name k))) v])) {}) [:titulo :descripcion :es_publica :youtube_url])
            merged (merge prev updates)]
        (swap! mem-parrandas assoc id merged)
        merged))
    (assoc (or m {}) :id id)))

(defn add-parranda-item! [parranda-id {:keys [composicion_id orden anecdota]}]
  (let [id (next-id!)
        parranda-id (long parranda-id)
        composicion_id (long composicion_id)
        orden (int orden)
        anecdota (str anecdota)]
    (swap! mem-parranda-items assoc id {:id id :parranda_id parranda-id :composicion_id composicion_id :orden orden :anecdota anecdota})
    {:id id :parranda_id parranda-id :composicion_id composicion_id :orden orden :anecdota anecdota}))

(defn get-parranda-items [parranda-id]
  (let [parranda-id (long (if (string? parranda-id) (Long/parseLong parranda-id) parranda-id))]
    (sort-by :orden (filter #(= parranda-id (long (:parranda_id %))) (vals @mem-parranda-items)))))

(defn update-parranda-item! [id m]
  (let [id (long (if (string? id) (Long/parseLong id) id))]
    (when-let [prev (get @mem-parranda-items id)]
      (swap! mem-parranda-items assoc id (merge prev m)))
    (assoc m :id id)))

(defn delete-parranda-item! [id]
  (let [id (long (if (string? id) (Long/parseLong id) id))]
    (swap! mem-parranda-items dissoc id)
    true))

;; --- Comentarios (por parranda) ---
(defn list-comentarios [parranda-id]
  (let [pid (long (if (string? parranda-id) (Long/parseLong (str parranda-id)) parranda-id))]
    (sort-by :id (filter #(= pid (long (:parranda_id %))) (vals @mem-comentarios)))))

(defn create-comentario! [usuario-id m]
  (let [m' (when (map? m) (into {} (for [[k v] m] [(if (keyword? k) k (keyword (name k))) v])))
        {:keys [parranda_id texto]} m'
        id (next-id!)
        uid (cond (nil? usuario-id) 0 (string? usuario-id) (long (Long/parseLong (str usuario-id))) :else (long usuario-id))
        parranda-id (long (or parranda_id 0))
        texto (str (or texto ""))]
    (swap! mem-comentarios assoc id {:id id :parranda_id parranda-id :usuario_id uid :texto texto})
    {:id id :parranda_id parranda-id :usuario_id uid :texto texto}))
