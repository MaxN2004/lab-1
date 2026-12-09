cd lab-1
venv\Scripts\activate
python manage.py runserver - запуск сервера
docker compose up -d - поднимаем базу

Получить одного сотрудника по id, обновить и удалить:
curl http://127.0.0.1:8000/api/employees/1/
curl -X PATCH http://127.0.0.1:8000/api/employees/1/ -H "Content-Type: application/json" -d '{"position": "Ведущий менеджер"}'
curl -X DELETE http://127.0.0.1:8000/api/employees/2/

http://127.0.0.1:8000/api/employees/
## Запуск в Docker

cp .env.example .env        # и заполнить SECRET_KEY, пароли
docker compose up -d --build
docker compose exec web python manage.py migrate
docker compose exec web python manage.py createsuperuser

Сайт: http://localhost:8000/, admin panel: http://localhost:8000/admin/

Для разработки (IDE, pre-commit) на хосте:

python -m venv venv && source venv/bin/activate
pip install -r requirements/dev.txt
pre-commit install

Ветки: `main` — релизы, `develop` — разработка, задачи — `feature/*` от `develop`.
git add README.md
git commit -m "docs: describe docker setup and branching"
git push -u origin feature/docker-dev
