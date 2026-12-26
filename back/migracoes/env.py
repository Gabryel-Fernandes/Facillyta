from alembic import context

from app import modelos
from app.banco import Base, motor

with motor.connect() as con:
    context.configure(connection=con, target_metadata=Base.metadata)
    with context.begin_transaction():
        context.run_migrations()
