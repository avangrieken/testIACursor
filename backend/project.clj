(defproject accordion-muse "0.1.0-SNAPSHOT"
  :description "The Accordion Digital Muse - API REST para juglares y parrandas vallenatas"
  :url "https://github.com/accordion-muse/backend"
  :license {:name "EPL-2.0 OR GPL-2.0-or-later WITH Classpath-exception-2.0"
            :url "https://www.eclipse.org/legal/epl-2.0/"}
  :dependencies [[org.clojure/clojure "1.11.1"]
                 [ring/ring-core "1.10.0"]
                 [ring/ring-jetty-adapter "1.10.0"]
                 [ring/ring-defaults "0.4.0"]
                 [ring/ring-json "0.5.1"]
                 [metosin/ring-http-response "0.9.3"]
                 [metosin/muuntaja "0.6.8"]
                 [metosin/reitit "0.5.18"]
                 [metosin/reitit-ring "0.5.18"]
                 [buddy/buddy-auth "3.0.323"]
                 [buddy/buddy-hashers "1.8.158"]
                 ;; [com.voltdb/voltdb-client "12.0.2"]  ; opcional: descomentar si usas VoltDB
                 [environ "1.2.0"]]
  :source-paths ["src/clj"]
  :main ^:skip-aot accordion-muse.core
  :target-path "target/%s"
  :profiles {:uberjar {:aot :all}
             :dev [:project/dev :profiles/dev]
             :profiles/dev {}
             :project/dev {:source-paths ["env/dev/clj"]
                           :resource-paths ["env/dev/resources"]}})
