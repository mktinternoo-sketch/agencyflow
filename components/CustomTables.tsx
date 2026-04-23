
import React, { useState } from 'react';
import { CustomTable, TableColumn, TableRow } from '../types';
import { ICONS } from '../constants';

const CustomTables: React.FC = () => {
  const [activeTableId, setActiveTableId] = useState<string | null>(null);
  
  const [tables, setTables] = useState<CustomTable[]>([
    {
      id: 'tab1',
      name: 'Budget de Tráfego 2024',
      columns: [
        { id: 'c1', header: 'Campanha', type: 'text' },
        { id: 'c2', header: 'Canal', type: 'select' },
        { id: 'c3', header: 'Investimento (R$)', type: 'number' },
        { id: 'c4', header: 'Data Início', type: 'date' },
      ],
      rows: [
        { id: 'r1', data: { c1: 'Black Friday Tech', c2: 'Meta Ads', c3: 5000, c4: '2024-11-01' } },
        { id: 'r2', data: { c1: 'Brand Awareness', c2: 'Google Ads', c3: 2000, c4: '2024-01-15' } },
      ]
    }
  ]);

  const activeTable = tables.find(t => t.id === activeTableId) || tables[0];

  const addRow = () => {
    const newRow: TableRow = {
      id: Math.random().toString(36).substr(2, 9),
      data: {}
    };
    setTables(tables.map(t => t.id === activeTable.id ? { ...t, rows: [...t.rows, newRow] } : t));
  };

  const deleteRow = (rowId: string) => {
    if (window.confirm('Excluir este registro permanentemente?')) {
      setTables(prev => prev.map(t => {
        if (t.id === activeTable.id) {
          return { ...t, rows: t.rows.filter(r => r.id !== rowId) };
        }
        return t;
      }));
    }
  };

  const createTable = () => {
    const newTable: CustomTable = {
      id: Math.random().toString(36).substr(2, 9),
      name: 'Nova Tabela',
      columns: [{ id: 'tc1', header: 'Nome', type: 'text' }],
      rows: [{ id: 'tr1', data: { tc1: 'Exemplo' } }]
    };
    setTables([...tables, newTable]);
    setActiveTableId(newTable.id);
  };

  return (
    <div className="flex-1 bg-white dark:bg-notion-dark flex flex-col h-full text-[#37352f] dark:text-notion-darkText transition-colors duration-500">
      <div className="px-12 py-10 border-b border-gray-100 dark:border-notion-darkBorder flex items-center justify-between">
        <div className="flex items-center gap-6">
          <div className="p-3 bg-brand/10 text-brand rounded-2xl shadow-inner">
            {ICONS.Tables}
          </div>
          <div>
            <h1 className="text-3xl font-black dark:text-white tracking-tighter uppercase">{activeTable.name}</h1>
            <p className="text-gray-400 dark:text-gray-600 text-xs font-bold uppercase tracking-widest mt-1">Base de Dados Customizada</p>
          </div>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={createTable}
            className="text-[10px] font-black uppercase tracking-widest text-gray-500 hover:text-brand px-5 py-2.5 rounded-xl border border-gray-100 dark:border-notion-darkBorder hover:border-brand/30 transition-all"
          >
            Nova Tabela
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-12">
        <div className="rounded-[32px] border border-gray-100 dark:border-notion-darkBorder overflow-hidden bg-white dark:bg-notion-darkCard shadow-2xl">
          <table className="w-full text-left border-collapse table-fixed">
            <thead>
              <tr className="bg-gray-50/50 dark:bg-black/20">
                <th className="w-12 px-4 py-4 border-b border-gray-100 dark:border-notion-darkBorder"></th>
                {activeTable.columns.map(col => (
                  <th key={col.id} className="px-6 py-4 text-[10px] font-black text-gray-400 dark:text-gray-600 uppercase tracking-widest border-b border-r border-gray-100 dark:border-notion-darkBorder">
                    <div className="flex items-center gap-2">
                      <span className="text-brand opacity-50">{ICONS.Hash}</span>
                      {col.header}
                    </div>
                  </th>
                ))}
                <th className="px-4 py-4 border-b border-gray-100 dark:border-notion-darkBorder w-20"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-notion-darkBorder">
              {activeTable.rows.map((row, idx) => (
                <tr key={row.id} className="hover:bg-brand/[0.02] transition-colors group">
                  <td className="px-4 py-5 text-[10px] font-black text-gray-300 dark:text-gray-700 text-center">{idx + 1}</td>
                  {activeTable.columns.map(col => (
                    <td key={col.id} className="px-6 py-5 border-r border-gray-50 dark:border-notion-darkBorder">
                      <input 
                        type={col.type === 'number' ? 'number' : 'text'}
                        defaultValue={row.data[col.id]}
                        className="bg-transparent w-full focus:outline-none focus:ring-1 focus:ring-brand/30 rounded px-2 py-1 text-sm font-bold dark:text-gray-200"
                      />
                    </td>
                  ))}
                  <td className="px-4 py-5 text-right">
                    <button 
                      onClick={() => deleteRow(row.id)}
                      className="text-gray-200 dark:text-gray-800 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all p-2 rounded-lg"
                    >
                      {ICONS.Trash}
                    </button>
                  </td>
                </tr>
              ))}
              <tr>
                <td colSpan={activeTable.columns.length + 2}>
                  <button 
                    onClick={addRow}
                    className="w-full py-6 flex items-center justify-center gap-3 text-gray-300 dark:text-gray-800 hover:text-brand font-black uppercase text-[10px] tracking-[0.3em] transition-all hover:bg-brand/[0.02]"
                  >
                    {ICONS.Plus} Novo Registro
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default CustomTables;
