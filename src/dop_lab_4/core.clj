(ns dop-lab-4.core
  (:require [ring.adapter.jetty :as jetty]
            [ring.middleware.params :refer [wrap-params]]
            [ring.middleware.session :refer [wrap-session]]
            [ring.middleware.defaults :refer [wrap-defaults site-defaults]]
            [dop-lab-4.handler :refer [app-routes]]))

(def app
  (-> app-routes
      wrap-params
      wrap-session
      (wrap-defaults (-> site-defaults
                         (assoc-in [:security :anti-forgery] false)))))

(defn init []
  (println "===============================================")
  (println " Доп по лабе№2 к лабе№4")
  (println " ФИО: Разгоняев Максим Витальевич")
  (println " Группа: P3231")
  (println " Вариант: 2211")
  (println "===============================================")
  (println "Сервер запущен на http://localhost:8080"))

(defn start-server [port]
  (jetty/run-jetty app {:port port :join? false}))

(defn -main [& args]
  (let [port (or (System/getenv "PORT") "8080")]
    (init)
    (start-server (Integer/parseInt port))))