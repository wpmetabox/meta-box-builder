import { __ } from '@wordpress/i18n';
import dotProp from 'dot-prop';
import { create } from 'zustand';
import useActiveField from './hooks/useActiveField';
import { ensureArray, maybeArrayToObject, remapFieldName, ucwords, uniqid } from './functions';
import useClipboard from './hooks/useClipboard';
import useColumns from './hooks/useColumns';
import useNavPanel from './hooks/useNavPanel';
import useSettings from './hooks/useSettings';

const areFieldsEqual = ( a, b ) => a.length === b.length && a.every( ( field, index ) => field._id === b[ index ]._id );

export const createNewField = type => {
	const id = `${ type }_${ uniqid() }`;
	if ( type === 'group' ) {
		createList( { id, fields: [] } );
	}

	return {
		_id: id,
		_new: true,
		type,
		id,
		name: ucwords( type, '_' )
	};
};

const getPrefix = () => useSettings.getState().getPrefix() || '';

const remapConditionalLogic = ( conditionalLogic, remap ) => ( {
	...conditionalLogic,
	when: Object.fromEntries( Object.entries( maybeArrayToObject( conditionalLogic.when, 'id' ) ).map(
		( [ key, rule ] ) => [ key, { ...rule, name: remapFieldName( rule.name, remap ) } ]
	) ),
} );

// A rule name is the field id, with the group prefix when the group has one.
const clonedRuleName = ( name, newIds, remap ) => {
	if ( newIds[ name ] ) {
		return newIds[ name ];
	}

	for ( const prefix of [ getPrefix(), remap?.prefix, remap?.sourcePrefix ] ) {
		const id = prefix && name?.startsWith( prefix ) && newIds[ name.slice( prefix.length ) ];
		if ( id ) {
			return `${ prefix }${ id }`;
		}
	}

	return name;
};

// Copy and duplicate get a new id. A cut keeps its id so saved data stays linked.
const cloneField = ( source, remap, keepId ) => {
	const { fields: subFields, ...field } = structuredClone( source );
	const id = `${ field.type }_${ uniqid() }`;
	const newField = { ...field, _id: id, id: keepId ? field.id : id };

	// Copy, duplicate and paste get a new id, so no saved data is linked to them.
	if ( !keepId ) {
		newField._no_data = true;
	}

	if ( remap && field.conditional_logic?.when ) {
		newField.conditional_logic = remapConditionalLogic( field.conditional_logic, remap );
	}
	if ( field.columns && field.columns != 12 ) {
		useColumns.getState().addFieldId( id );
	}
	if ( field.type === 'group' ) {
		const fields = ensureArray( subFields );
		const clones = fields.map( subField => cloneField( subField, remap, keepId ) );
		// Sub-field rules still name the original ids. A cut keeps those ids.
		if ( !keepId ) {
			const newIds = Object.fromEntries( clones.map( ( clone, index ) => [ fields[ index ].id, clone.id ] ) );
			for ( const clone of clones ) {
				for ( const rule of Object.values( maybeArrayToObject( clone.conditional_logic?.when, 'id' ) ) ) {
					rule.name = clonedRuleName( rule.name, newIds, remap );
				}
			}
		}
		createList( { id, fields: clones } );
	}

	return newField;
};

export const takeFromClipboard = () => {
	const { field: clipboard, setField } = useClipboard.getState();
	if ( !clipboard ) {
		return;
	}

	const keepId = clipboard.mode === 'cut';
	const field = cloneField( clipboard.value, {
		sourcePrefix: clipboard.prefix,
		prefix: getPrefix(),
		fieldIds: clipboard.fieldIds,
	}, keepId );

	// A cut can be pasted once.
	if ( keepId ) {
		setField( null );
	}

	window.mbbShowNotification( __( 'Pasted.', 'meta-box-builder' ) );
	return field;
};

const lists = new Map();

const createList = ( { id = '', fields = [] } ) => {
	if ( lists.has( id ) ) {
		return lists.get( id );
	}

	const list = create( ( set, get ) => ( {
		id,
		fields,

		insertField: ( field, position = get().fields.length ) => {
			if ( position < 0 || position > get().fields.length ) {
				console.error( `%cInvalid position: ${ position }.`, 'color:red' );
				return;
			}
			// An empty clipboard returns no field.
			if ( !field ) {
				return;
			}

			set( state => ( { fields: state.fields.toSpliced( position, 0, field ) } ) );
			setFieldActive( field._id );
			useNavPanel.getState().setNavPanel( 'field-settings' );
		},
		indexOf: fieldId => get().fields.findIndex( f => f._id === fieldId ),
		removeField: ( fieldId ) => {
			const { navPanel, setNavPanel } = useNavPanel.getState();
			const { removeFieldId } = useColumns.getState();

			// Get the current list state before removing the field
			const currentState = get();
			const currentIndex = currentState.fields.findIndex( f => f._id === fieldId );
			const isCurrentActive = useActiveField.getState().fieldId === fieldId;
			const isCurrentListGroup = currentState.id !== 'root';

			// Remove the field
			set( state => ( {
				fields: state.fields.filter( f => f._id !== fieldId )
			} ) );
			removeFieldId( fieldId );

			if ( !isCurrentActive ) {
				return;
			}

			// Handle active field logic after deletion
			const newState = get();
			let newActiveFieldId = null;

			if ( newState.fields.length > 0 ) {
				// If there are remaining fields, try to set the next field as active
				if ( currentIndex < newState.fields.length ) {
					// Next field exists
					newActiveFieldId = newState.fields[ currentIndex ]._id;
				} else if ( currentIndex > 0 ) {
					// No next field, but previous field exists
					newActiveFieldId = newState.fields[ currentIndex - 1 ]._id;
				}
			}

			if ( newActiveFieldId ) {
				// Set the new active field
				setFieldActive( newActiveFieldId );
			} else if ( isCurrentListGroup ) {
				// No fields left in group, set the group as active
				setFieldActive( currentState.id );
			} else {
				// Root list with no fields, set nav panel to field-group-settings
				setNavPanel( 'field-group-settings' );
			}
		},
		updateField: ( fieldId, key, value ) => {
			const field = get().fields.find( f => f._id === fieldId );
			if ( !field ) {
				return;
			}

			// Get the current value using dot notation, to be able to update nested properties.
			const currentValue = dotProp.get( field, key );

			// Don't update if the value is the same
			if ( currentValue === value ) {
				return;
			}

			// If changing to group type, create a new list for the field
			if ( key === 'type' && value === 'group' && currentValue !== 'group' ) {
				createList( {
					id: fieldId,
					fields: [],
				} );
			}

			// Create a deep clone of the field to avoid reference issues
			const updatedField = structuredClone( field );

			// Set the value using dot notation to work with nested properties like admin_columns, tooltip, etc.
			dotProp.set( updatedField, key, value );

			set( state => ( {
				fields: state.fields.map( f =>
					f._id === fieldId ? updatedField : f
				)
			} ) );

			if ( key === 'columns' ) {
				const { removeFieldId, addFieldId } = useColumns.getState();
				if ( value == 12 || !value ) {
					removeFieldId( fieldId );
				} else {
					addFieldId( fieldId );
				}
			}
		},
		moveFieldUp: ( fieldId ) => set( state => {
			const index = state.fields.findIndex( f => f._id === fieldId );
			if ( index <= 0 ) {
				return state;
			}

			let newFields = [ ...state.fields ];
			[ newFields[ index - 1 ], newFields[ index ] ] = [ newFields[ index ], newFields[ index - 1 ] ];

			return { fields: newFields };
		} ),
		moveFieldDown: ( fieldId ) => set( state => {
			const index = state.fields.findIndex( f => f._id === fieldId );
			if ( index >= state.fields.length - 1 ) {
				return state;
			}

			let newFields = [ ...state.fields ];
			[ newFields[ index ], newFields[ index + 1 ] ] = [ newFields[ index + 1 ], newFields[ index ] ];

			return { fields: newFields };
		} ),
		setFields: ( fields ) => {
			if ( areFieldsEqual( get().fields, fields ) ) {
				return;
			}

			set( { fields } );
		},
	} ) );

	lists.set( id, list );
	return list;
};

const getList = id => {
	if ( lists.has( id ) ) {
		return lists.get( id );
	}
	console.error( `%cList with id "${ id }" not found.`, 'color:red' );
};

// Get the field to save: without temporary keys, and with sub-fields for groups.
// _new, _no_data, _id_changed and _original_id are used in the builder. chosen and selected are used by SortableJS.
const buildField = ( { _new, _no_data, _id_changed, _id_edited, _original_id, chosen, selected, ...field } ) => (
	field.type === 'group' && lists.has( field._id )
		? { ...field, fields: lists.get( field._id ).getState().fields.map( buildField ) }
		: field
);

// Clipboard keeps "no saved data" (also for sub-fields) so a cut of an unsaved field does not warn after paste.
const toClipboardField = field => {
	const built = buildField( field );
	const unsaved = ( field._new || field._no_data ) && ! field._id_edited;
	const result = unsaved ? { ...built, _no_data: true } : built;

	return field.type === 'group' && lists.has( field._id )
		? { ...result, fields: lists.get( field._id ).getState().fields.map( toClipboardField ) }
		: result;
};

export const duplicateOf = field => {
	const newField = cloneField( buildField( field ) );
	newField.name += __( ' (Copy)', 'meta-box-builder' );
	return newField;
};

export const buildFieldsTree = () => ( lists.get( 'root' )?.getState().fields || [] ).map( buildField );

export const copyField = ( field, mode ) => {
	useClipboard.getState().setField( {
		mode,
		prefix: getPrefix(),
		fieldIds: [ ...lists.values() ].flatMap( list => list.getState().fields ).map( item => item.id ).filter( Boolean ),
		value: toClipboardField( field ),
	} );

	// Remove the field now so a paste cannot land inside it.
	if ( mode === 'cut' ) {
		findFieldList( field._id ).getState().removeField( field._id );
	}
};

// Parse fields and put into the lists.
// Recursively put groups' fields into other lists.
const parseLists = ( obj, listId ) => {
	let fields = ensureArray( obj.fields );
	fields = fields.filter( field => field.type );

	createList( { id: listId, fields } );

	fields.forEach( field => {
		if ( field.type === 'group' ) {
			parseLists( field, field._id );
		}
	} );
};
parseLists( MbbApp, 'root' );

const findFieldList = fieldId => [ ...lists.values() ].find( list => list.getState().fields.some( field => field._id === fieldId ) );

const setFieldActive = fieldId => useActiveField.getState().setFieldActive( fieldId );

export const isInGroup = fieldId => {
	const list = findFieldList( fieldId );
	return list && list.getState().id !== 'root';
};

const fieldIdsWithCustomColumns = [ ...lists.values() ]
	.flatMap( store => store.getState().fields )
	.filter( field => field.columns && field.columns != 12 )
	.map( field => field._id );

useColumns.getState().init( fieldIdsWithCustomColumns );

export { lists };

export default getList;
