import sqlalchemy as sa
from alembic import op

revision = '0001'
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table('usuarios',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('nome', sa.String(length=80), nullable=False),
    sa.Column('telefone', sa.String(length=11), nullable=False),
    sa.Column('senha_hash', sa.String(length=72), nullable=False),
    sa.Column('codigo_hash', sa.String(length=72), nullable=False),
    sa.Column('versao_sessao', sa.Integer(), nullable=False),
    sa.Column('tentativas', sa.Integer(), nullable=False),
    sa.Column('bloqueado_ate', sa.DateTime(timezone=True), nullable=True),
    sa.Column('meta', sa.Date(), nullable=False),
    sa.Column('foto', sa.Text(), nullable=True),
    sa.Column('criado_em', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('telefone')
    )
    op.create_table('dividas',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('usuario_id', sa.Integer(), nullable=False),
    sa.Column('quem', sa.String(length=80), nullable=False),
    sa.Column('parcelada', sa.Boolean(), nullable=False),
    sa.Column('prioridade', sa.Boolean(), nullable=False),
    sa.Column('registrada_em', sa.Date(), nullable=False),
    sa.Column('excluida_em', sa.DateTime(timezone=True), nullable=True),
    sa.ForeignKeyConstraint(['usuario_id'], ['usuarios.id'], ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_dividas_usuario_id'), 'dividas', ['usuario_id'], unique=False)
    op.create_table('entradas',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('usuario_id', sa.Integer(), nullable=False),
    sa.Column('nome', sa.String(length=80), nullable=False),
    sa.Column('valor', sa.BigInteger(), nullable=False),
    sa.Column('data', sa.Date(), nullable=False),
    sa.Column('excluida_em', sa.DateTime(timezone=True), nullable=True),
    sa.ForeignKeyConstraint(['usuario_id'], ['usuarios.id'], ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_entradas_usuario_id'), 'entradas', ['usuario_id'], unique=False)
    op.create_table('parcelas',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('divida_id', sa.Integer(), nullable=False),
    sa.Column('numero', sa.Integer(), nullable=False),
    sa.Column('vencimento', sa.Date(), nullable=False),
    sa.Column('valor', sa.BigInteger(), nullable=False),
    sa.Column('paga_em', sa.Date(), nullable=True),
    sa.Column('antes_do_registro', sa.Boolean(), nullable=False),
    sa.ForeignKeyConstraint(['divida_id'], ['dividas.id'], ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('divida_id', 'numero')
    )


def downgrade() -> None:
    op.drop_table('parcelas')
    op.drop_index(op.f('ix_entradas_usuario_id'), table_name='entradas')
    op.drop_table('entradas')
    op.drop_index(op.f('ix_dividas_usuario_id'), table_name='dividas')
    op.drop_table('dividas')
    op.drop_table('usuarios')
