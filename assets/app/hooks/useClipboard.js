import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const useClipboard = create( persist( set => ( {
	conditional_logic: null,
	field: null,
	moved: null,
	copyConditionalLogic: value => set( { conditional_logic: value } ),
	setField: value => set( { field: value } ),
	setMoved: value => set( { moved: value } ),
} ), { name: 'mbb-clipboard' } ) );

// Pick up copies made in other browser tabs.
window.addEventListener( 'storage', event => event.key === 'mbb-clipboard' && useClipboard.persist.rehydrate() );

export default useClipboard;
