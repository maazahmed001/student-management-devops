network_name       = "student-mgmt-tf-network"
volume_name        = "student-mgmt-tf-pgdata"
db_image           = "postgres:16-alpine"
db_container_name  = "student-mgmt-tf-db"
app_image_name     = "student-mgmt:v1"
app_container_name = "student-mgmt-tf-app"
app_port           = 5050
app_version        = "1.0.0-terraform"
