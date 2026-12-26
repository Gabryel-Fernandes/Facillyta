import sqlalchemy as sa
from alembic import op

revision = '0002'
down_revision = '0001'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table('guardados',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('usuario_id', sa.Integer(), nullable=False),
    sa.Column('nome', sa.String(length=80), nullable=False),
    sa.Column('valor', sa.BigInteger(), nullable=False),
    sa.Column('retirada', sa.Boolean(), nullable=False),
    sa.Column('data', sa.Date(), nullable=False),
    sa.Column('excluida_em', sa.DateTime(timezone=True), nullable=True),
    sa.ForeignKeyConstraint(['usuario_id'], ['usuarios.id'], ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_guardados_usuario_id'), 'guardados', ['usuario_id'], unique=False)
    op.create_table('recebiveis',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('usuario_id', sa.Integer(), nullable=False),
    sa.Column('nome', sa.String(length=80), nullable=False),
    sa.Column('valor', sa.BigInteger(), nullable=False),
    sa.Column('previsto', sa.Date(), nullable=True),
    sa.Column('registrado_em', sa.Date(), nullable=False),
    sa.Column('recebido_em', sa.Date(), nullable=True),
    sa.Column('excluida_em', sa.DateTime(timezone=True), nullable=True),
    sa.ForeignKeyConstraint(['usuario_id'], ['usuarios.id'], ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_recebiveis_usuario_id'), 'recebiveis', ['usuario_id'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_recebiveis_usuario_id'), table_name='recebiveis')
    op.drop_table('recebiveis')
    op.drop_index(op.f('ix_guardados_usuario_id'), table_name='guardados')
    op.drop_table('guardados')
