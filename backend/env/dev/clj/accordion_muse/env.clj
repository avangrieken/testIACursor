(ns accordion-muse.env
  (:require [clojure.tools.logging :as log]))

(def defaults
  {:init (fn [] (log/info "Entorno de desarrollo cargado"))
   :start (fn [] (log/info "Iniciando servidor de desarrollo"))
   :stop (fn [] (log/info "Servidor detenido"))})
