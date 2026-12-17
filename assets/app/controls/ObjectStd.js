import DivRow from './DivRow';
import ReactAsyncSelect from './ReactAsyncSelect';
import { fetcher } from '../hooks/useFetch';

const ObjectStd = ( { name, field, defaultValue, updateField, ...rest } ) => {
	const isMulti = !! field.multiple || [ 'checkbox_list', 'checkbox_tree', 'select_tree' ].includes( field.field_type );
	const object = { post: 'ID', user: 'user_id' }[ field.type ] || [ field.taxonomy ].flat().filter( Boolean ).join( ',' ) || 'category';

	const loadOptions = s => fetcher( {
		api: 'include-exclude',
		params: { name: object, s, post_types: field.post_type },
	} );

	const ids = String( defaultValue || '' ).split( ',' ).filter( Boolean ).map( Number );
	const labels = field._std_label || [];

	const onChange = items => {
		items = [ items || [] ].flat();
		updateField( name, items.map( item => item.value ).join( ',' ) );
		updateField( name.replace( /\[std\]$/, '[_std_label]' ), items.map( item => item.label ) );
	};

	return (
		<DivRow { ...rest }>
			<ReactAsyncSelect
				key={ JSON.stringify( [ field.post_type, field.taxonomy, isMulti ] ) }
				className="mbb-object-std"
				isMulti={ isMulti }
				defaultValue={ { value: ids, label: ids.map( ( id, i ) => labels[ i ] || id ) } }
				loadOptions={ loadOptions }
				onChange={ onChange }
			/>
		</DivRow>
	);
};

export default ObjectStd;
